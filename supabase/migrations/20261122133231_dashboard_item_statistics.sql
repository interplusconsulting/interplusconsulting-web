begin;

create schema if not exists dashboard_private;
grant usage on schema dashboard_private to authenticated;

create table if not exists dashboard_private.item_engagement (
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  exam_id uuid references public.exams(id) on delete cascade,
  event text not null check (event in ('course_view', 'course_start', 'exam_view', 'exam_start')),
  check (
    (event in ('course_view', 'course_start') and course_id is not null and exam_id is null)
    or (event in ('exam_view', 'exam_start') and exam_id is not null and course_id is null)
  ),
  unique nulls not distinct (user_id, course_id, exam_id, event)
);
alter table dashboard_private.item_engagement enable row level security;
revoke all on dashboard_private.item_engagement from public, anon, authenticated;

create index if not exists dashboard_engagement_course on dashboard_private.item_engagement (course_id, event, user_id) where course_id is not null;
create index if not exists dashboard_engagement_exam on dashboard_private.item_engagement (exam_id, event, user_id) where exam_id is not null;
create index if not exists dashboard_orders_course on public.orders (course_id, user_id) where status = 'approved' and course_id is not null;
create index if not exists dashboard_orders_exam on public.orders (exam_id, user_id) where status = 'approved' and exam_id is not null;
create index if not exists dashboard_progress_lesson on public.lesson_progress (lesson_id, user_id);
create index if not exists dashboard_quiz_lesson on public.quiz_attempts (lesson_id, user_id);
create index if not exists dashboard_enrollments_course on public.enrollments (course_id, user_id);
create index if not exists dashboard_access_exam on public.exam_access (exam_id, user_id);

create or replace function dashboard_private.record_item_engagement(p_id uuid, p_event text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
begin
  if not exists (select 1 from public.profiles p where p.id = member_id and p.is_active and p.role = 'student') then
    return;
  end if;
  if p_event in ('course_view', 'course_start') then
    insert into dashboard_private.item_engagement (user_id, course_id, event)
    select member_id, c.id, p_event from public.courses c where c.id = p_id and
      ((p_event = 'course_view' and c.is_published) or (p_event = 'course_start' and public.has_course_access(c.id)))
    on conflict do nothing;
  elsif p_event in ('exam_view', 'exam_start') then
    insert into dashboard_private.item_engagement (user_id, exam_id, event)
    select member_id, e.id, p_event from public.exams e where e.id = p_id and e.is_published
      and (p_event = 'exam_view' or public.has_exam_access(e.id))
    on conflict do nothing;
  end if;
end;
$$;

create or replace function dashboard_private.item_statistics(p_kind text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Admins only';
  end if;
  if p_kind = 'courses' then
    select coalesce(jsonb_agg(to_jsonb(stats) order by stats.title, stats.id), '[]'::jsonb) into result
    from (
      select c.id, c.title, c.is_published,
        (select count(distinct o.user_id) from public.orders o where o.course_id = c.id and o.status = 'approved') as buyers,
        (select count(*) from dashboard_private.item_engagement e where e.course_id = c.id and e.event = 'course_view') as views,
        case when c.price = 0 then (
          select count(*) from public.enrollments e where e.course_id = c.id
            and not exists (select 1 from public.orders o where o.course_id = c.id and o.user_id = e.user_id and o.status = 'approved')
        ) end as free_claims,
        (select count(*) from (
          select e.user_id from dashboard_private.item_engagement e where e.course_id = c.id and e.event = 'course_start'
          union
          select p.user_id from public.lessons l join public.lesson_progress p on p.lesson_id = l.id where l.course_id = c.id
          union
          select q.user_id from public.lessons l join public.quiz_attempts q on q.lesson_id = l.id where l.course_id = c.id
        ) learners) as started,
        progress.people as completed,
        quiz.people as quiz_users, quiz.submissions as quiz_submissions
      from public.courses c
      cross join lateral (
        select count(distinct p.user_id) as people from public.lessons l
        join public.lesson_progress p on p.lesson_id = l.id where l.course_id = c.id
      ) progress
      cross join lateral (
        select count(distinct q.user_id) as people, count(*) as submissions from public.lessons l
        join public.quiz_attempts q on q.lesson_id = l.id where l.course_id = c.id
      ) quiz
    ) stats;
  elsif p_kind = 'exams' then
    select coalesce(jsonb_agg(to_jsonb(stats) order by stats.title, stats.id), '[]'::jsonb) into result
    from (
      select e.id, e.title, e.is_published,
        (select count(distinct o.user_id) from public.orders o where o.exam_id = e.id and o.status = 'approved') as buyers,
        (select count(*) from dashboard_private.item_engagement a where a.exam_id = e.id and a.event = 'exam_view') as views,
        case when e.price = 0 and e.course_id is null then (
          select count(*) from public.exam_access a where a.exam_id = e.id
            and not exists (select 1 from public.orders o where o.exam_id = e.id and o.user_id = a.user_id and o.status = 'approved')
        ) end as free_claims,
        (select count(*) from dashboard_private.item_engagement a where a.exam_id = e.id and a.event = 'exam_start') as started
      from public.exams e
    ) stats;
  else
    raise exception using errcode = '22023', message = 'Invalid statistics kind';
  end if;
  return result;
end;
$$;

create or replace function public.record_item_engagement(p_id uuid, p_event text)
returns void language sql security invoker set search_path = '' as $$
  select dashboard_private.record_item_engagement(p_id, p_event);
$$;

create or replace function public.dashboard_item_statistics(p_kind text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select dashboard_private.item_statistics(p_kind);
$$;

revoke execute on function dashboard_private.record_item_engagement(uuid, text), dashboard_private.item_statistics(text),
  public.record_item_engagement(uuid, text), public.dashboard_item_statistics(text) from public, anon;
grant execute on function dashboard_private.record_item_engagement(uuid, text), dashboard_private.item_statistics(text),
  public.record_item_engagement(uuid, text), public.dashboard_item_statistics(text) to authenticated;

commit;
