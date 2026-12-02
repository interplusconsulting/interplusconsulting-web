-- Limits and admin history. Run once in Supabase → SQL Editor, after migration-security-hardening.sql. Safe to run again.
begin;

-- 1) Slips: at most 10 uploads per day and 100 in total per member; owners may delete files no order uses.
create or replace function public.can_upload_slip()
returns boolean language sql volatile security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
    and (select count(*) < 100 and count(*) filter (where o.created_at > now() - interval '1 day') < 10
         from storage.objects o where o.bucket_id = 'slips' and o.name like auth.uid()::text || '/%');
$$;
revoke all on function public.can_upload_slip() from public, anon;
grant execute on function public.can_upload_slip() to authenticated;

drop policy if exists "slips: owner upload" on storage.objects;
create policy "slips: owner upload" on storage.objects for insert with check (
  bucket_id = 'slips' and (storage.foldername(name))[1] = auth.uid()::text and public.can_upload_slip()
);
drop policy if exists "slips: owner delete unused" on storage.objects;
create policy "slips: owner delete unused" on storage.objects for delete using (
  bucket_id = 'slips' and (storage.foldername(name))[1] = auth.uid()::text
  and not exists (select 1 from public.orders o where o.slip_path = storage.objects.name)
);

-- 2) Quizzes: at most 200 answers per attempt and 30 attempts per lesson per hour.
create or replace function public.submit_quiz(p_lesson uuid, p_answers int[])
returns table (score int, total int, correct int[])
language plpgsql security definer set search_path = public as $$
declare
  v_course uuid;
  v_key int[];
  v_score int := 0;
  i int;
begin
  select course_id into v_course from public.lessons where id = p_lesson;
  if v_course is null or not public.has_course_access(v_course) then
    raise exception 'No access to this lesson';
  end if;
  if coalesce(cardinality(p_answers), 0) > 200 then raise exception 'Too many attempts'; end if;
  perform pg_advisory_xact_lock(hashtextextended('quiz:' || auth.uid()::text || p_lesson::text, 0));
  if (select count(*) from public.quiz_attempts a
      where a.user_id = auth.uid() and a.lesson_id = p_lesson and a.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many attempts';
  end if;
  select answers into v_key from public.quiz_keys where lesson_id = p_lesson;
  v_key := coalesce(v_key, '{}');
  for i in 1 .. coalesce(array_length(v_key, 1), 0) loop
    if p_answers[i] is not distinct from v_key[i] then v_score := v_score + 1; end if;
  end loop;
  insert into public.quiz_attempts (user_id, lesson_id, answers, score, total)
  values (auth.uid(), p_lesson, p_answers, v_score, coalesce(array_length(v_key, 1), 0));
  return query select v_score, coalesce(array_length(v_key, 1), 0), v_key;
end;
$$;

-- 3) Contact form: salted hash, IPv6 counted per /64 network, old rows removed on schedule.
--    10 per hour per visitor, 300 per hour in total.
create table if not exists private.contact_salt (id int primary key default 1 check (id = 1), salt text not null);
alter table private.contact_salt enable row level security;
revoke all on private.contact_salt from public, anon, authenticated;
insert into private.contact_salt (salt) values (gen_random_uuid()::text || gen_random_uuid()::text) on conflict (id) do nothing;

create or replace function public.limit_contact_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_address inet;
  v_visitor text := '';
begin
  if public.is_admin() then return new; end if;
  new.id := gen_random_uuid();
  new.created_at := now();
  begin
    v_address := nullif(v_headers ->> 'cf-connecting-ip', '')::inet;
  exception when others then v_address := null;
  end;
  if v_address is not null then
    if family(v_address) = 6 then v_address := network(set_masklen(v_address, 64)); end if;
    select encode(sha256(convert_to(s.salt || v_address::text, 'UTF8')), 'hex') into v_visitor from private.contact_salt s where s.id = 1;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(815001); -- count and insert as one step
  delete from private.contact_rate where created_at < now() - interval '1 hour';
  if (select count(*) from private.contact_rate) >= 300
     or (v_visitor <> '' and (select count(*) from private.contact_rate where visitor = v_visitor) >= 10) then
    raise exception 'Too many requests';
  end if;
  insert into private.contact_rate (visitor) values (v_visitor);
  return new;
end;
$$;
delete from private.contact_rate; -- hashes made without a salt

create extension if not exists pg_cron;
select cron.schedule('contact-rate-cleanup', '*/15 * * * *', $$delete from private.contact_rate where created_at < now() - interval '1 hour'$$);

-- 4) Admin history: who changed roles, access, prices, payment details and orders. Admins can read it; nobody can edit it.
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor uuid,              -- null = database owner (SQL Editor)
  action text not null,
  target text not null default '',
  details jsonb not null default '{}'
);
create index if not exists admin_log_created on public.admin_log (created_at desc);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from public, anon, authenticated;
grant select on public.admin_log to authenticated;
drop policy if exists "admin_log: admin read" on public.admin_log;
create policy "admin_log: admin read" on public.admin_log for select using (public.is_admin());

create or replace function public.log_admin_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  o jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  n jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  r jsonb := case when tg_op = 'DELETE' then o else n end;
  v_fields text[];
  v_details jsonb;
begin
  if auth.uid() is not null and not public.is_admin() then return null; end if;
  if auth.uid() is null and tg_table_name in ('enrollments', 'exam_access') then return null; end if; -- e.g. account deletion
  if tg_table_name = 'profiles' and auth.uid()::text = r ->> 'id' and o -> 'role' = n -> 'role' and o -> 'is_active' = n -> 'is_active' then
    return null; -- admin editing their own name or phone
  end if;
  v_fields := case tg_table_name
    when 'profiles' then array['role', 'is_active', 'email', 'full_name', 'phone']
    when 'orders' then array['status', 'amount']
    when 'courses' then array['price', 'compare_at_price', 'is_published', 'title']
    when 'exams' then array['price', 'compare_at_price', 'is_published', 'title', 'course_id']
    when 'payment_settings' then array['promptpay_id', 'account_name', 'bank_name', 'account_number']
    else array['user_id', 'course_id', 'exam_id'] end;
  -- Names and phone numbers are recorded as "changed", not copied.
  select coalesce(jsonb_object_agg(f, case when f in ('full_name', 'phone') then '"changed"'::jsonb
      else jsonb_build_object('from', o -> f, 'to', n -> f) end), '{}'::jsonb)
    into v_details from unnest(v_fields) f where (o -> f) is distinct from (n -> f);
  if tg_op = 'UPDATE' and v_details = '{}'::jsonb then return null; end if;
  insert into public.admin_log (actor, action, target, details)
  values (auth.uid(), tg_table_name || '.' || lower(tg_op), coalesce(r ->> 'id', concat_ws('/', r ->> 'user_id', r ->> 'course_id', r ->> 'exam_id')), v_details);
  return null;
end;
$$;
revoke all on function public.log_admin_change() from public, anon, authenticated;

drop trigger if exists log_admin_change on public.profiles;
create trigger log_admin_change after update or delete on public.profiles for each row execute function public.log_admin_change();
drop trigger if exists log_admin_change on public.orders;
create trigger log_admin_change after update or delete on public.orders for each row execute function public.log_admin_change();
drop trigger if exists log_admin_change on public.enrollments;
create trigger log_admin_change after insert or delete on public.enrollments for each row execute function public.log_admin_change();
drop trigger if exists log_admin_change on public.exam_access;
create trigger log_admin_change after insert or delete on public.exam_access for each row execute function public.log_admin_change();
drop trigger if exists log_admin_change on public.courses;
create trigger log_admin_change after insert or update or delete on public.courses for each row execute function public.log_admin_change();
drop trigger if exists log_admin_change on public.exams;
create trigger log_admin_change after insert or update or delete on public.exams for each row execute function public.log_admin_change();
drop trigger if exists log_admin_change on public.payment_settings;
create trigger log_admin_change after update on public.payment_settings for each row execute function public.log_admin_change();

commit;
