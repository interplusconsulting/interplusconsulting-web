-- Security hardening: slip checks, suspended accounts, contact-form rate limit, field limits.
-- Run once in Supabase → SQL Editor, after all the other migrations. Safe to run again.
begin;

-- 1) Orders: everything the browser checks is checked again here, and buyers cannot set their own id or date.
create or replace function public.prepare_order()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not exists (select 1 from public.profiles where id = auth.uid() and is_active) then
    raise exception 'Not signed in';
  end if;
  if not public.is_admin() then
    new.id := gen_random_uuid();
    new.user_id := auth.uid();
    new.status := 'pending';
    new.note := '';
    new.created_at := now();
    new.reviewed_at := null;
    new.reviewed_by := null;
  end if;
  new.user_id := coalesce(new.user_id, auth.uid()); -- admins buying for themselves
  new.slip_ref := trim(coalesce(new.slip_ref, ''));
  -- Reference from the slip QR (read in the buyer's browser, so it is not proof of payment).
  if new.slip_ref !~ '^[!-~]{6,99}$' then raise exception 'Slip reference is not valid'; end if;
  -- The slip must be a file this buyer really uploaded to their own folder.
  if (storage.foldername(new.slip_path))[1] is distinct from new.user_id::text
     or not exists (select 1 from storage.objects o where o.bucket_id = 'slips' and o.name = new.slip_path) then
    raise exception 'Slip file is not valid';
  end if;
  if new.course_id is not null then
    select price + public.order_satang(new.user_id, new.course_id) into new.amount from public.courses where id = new.course_id and is_published and price > 0;
  else
    select price + public.order_satang(new.user_id, new.exam_id) into new.amount from public.exams where id = new.exam_id and is_published and price > 0;
  end if;
  if new.amount is null then raise exception 'Item is not available'; end if;
  return new;
end;
$$;

-- One slip per order, ignoring upper/lower case.
drop index if exists public.orders_unique_slip_ref;
create unique index orders_unique_slip_ref
  on public.orders (upper(slip_ref)) where slip_ref <> '' and status in ('pending', 'approved');
create unique index if not exists orders_unique_slip_path
  on public.orders (slip_path) where status in ('pending', 'approved');

-- Suspended accounts cannot upload slips either.
drop policy if exists "slips: owner upload" on storage.objects;
create policy "slips: owner upload" on storage.objects for insert with check (
  bucket_id = 'slips' and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active)
);

-- 2) Profiles: limit field lengths (existing rows are left alone) and keep the sign-up date fixed.
alter table public.profiles drop constraint if exists profiles_full_name_length;
alter table public.profiles add constraint profiles_full_name_length check (char_length(full_name) <= 120) not valid;
alter table public.profiles drop constraint if exists profiles_phone_length;
alter table public.profiles add constraint profiles_phone_length check (char_length(phone) <= 30) not valid;

create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() and (
    new.role <> old.role or new.is_active <> old.is_active or new.email <> old.email
    or new.id <> old.id or new.created_at <> old.created_at
  ) then
    raise exception 'Only admins can change role, status or email';
  end if;
  return new;
end;
$$;

-- 3) Contact form: at most 10 messages per hour per visitor and 100 per hour in total.
--    Only a hash of the visitor's address is kept, for one hour.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.contact_rate (
  visitor text not null,
  created_at timestamptz not null default now()
);
create index if not exists contact_rate_created on private.contact_rate (created_at);
alter table private.contact_rate enable row level security; -- no policies: only the trigger uses it
revoke all on private.contact_rate from public, anon, authenticated;

create or replace function public.limit_contact_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_address text := coalesce(v_headers ->> 'cf-connecting-ip', '');
  v_visitor text;
begin
  if public.is_admin() then return new; end if;
  new.id := gen_random_uuid();
  new.created_at := now();
  v_visitor := case when v_address = '' then '' else pg_catalog.md5('contact:' || v_address) end;

  perform pg_catalog.pg_advisory_xact_lock(815001); -- count and insert as one step
  delete from private.contact_rate where created_at < now() - interval '1 hour';
  if (select count(*) from private.contact_rate) >= 100
     or (v_visitor <> '' and (select count(*) from private.contact_rate where visitor = v_visitor) >= 10) then
    raise exception 'Too many requests';
  end if;
  insert into private.contact_rate (visitor) values (v_visitor);
  return new;
end;
$$;

drop trigger if exists limit_contact_requests on public.contact_requests;
create trigger limit_contact_requests before insert on public.contact_requests
  for each row execute function public.limit_contact_requests();

commit;
