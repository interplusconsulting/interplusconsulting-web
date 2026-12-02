-- Lock an account after 5 wrong passwords; unlock by resetting the password or by an admin; admins can set a password.
-- Run once in Supabase → SQL Editor, after migration-security-limits.sql. Safe to run again.
-- AFTER the website that uses login_check() is live, turn on Authentication → Auth Hooks →
-- "Customize Access Token (JWT) Claims hook" → Postgres function public.login_token_hook.
begin;

alter table public.profiles add column if not exists locked_at timestamptz;
alter table public.profiles add column if not exists must_change_password boolean not null default false;

create table if not exists private.login_attempts (
  email text primary key,
  fails int not null default 0,
  locked_at timestamptz,
  ticket_until timestamptz,        -- a correct password was just checked: one sign-in is allowed until then
  updated_at timestamptz not null default now()
);
create table if not exists private.login_rate (visitor text not null, created_at timestamptz not null default now());
create index if not exists login_rate_created on private.login_rate (created_at);
alter table private.login_attempts enable row level security;
alter table private.login_rate enable row level security;
revoke all on private.login_attempts, private.login_rate from public, anon, authenticated;

-- An admin who must change their password has no admin rights until they do.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active and not must_change_password);
$$;

-- Lock fields change only through the functions below (they set ip.system for their own transaction).
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(current_setting('ip.system', true), '') <> '1' and (
    new.locked_at is distinct from old.locked_at or new.must_change_password <> old.must_change_password
  ) then
    raise exception 'Only admins can change role, status or email';
  end if;
  if auth.uid() is not null and not public.is_admin() and (
    new.role <> old.role or new.is_active <> old.is_active or new.email <> old.email
    or new.id <> old.id or new.created_at <> old.created_at
  ) then
    raise exception 'Only admins can change role, status or email';
  end if;
  return new;
end;
$$;

-- Checks a password and counts wrong ones. Unknown emails behave the same, so nobody can tell which emails exist.
create or replace function public.login_check(p_email text, p_password text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_address inet;
  v_visitor text := '';
  v_user uuid;
  v_hash text;
  v_row private.login_attempts;
  v_ok boolean;
begin
  if v_email = '' or length(v_email) > 254 or length(coalesce(p_password, '')) not between 1 and 72 then
    return jsonb_build_object('status', 'invalid');
  end if;

  -- 30 checks per 5 minutes per visitor (IPv6 counted per /64 network).
  begin v_address := nullif(v_headers ->> 'cf-connecting-ip', '')::inet; exception when others then v_address := null; end;
  if v_address is not null then
    if family(v_address) = 6 then v_address := network(set_masklen(v_address, 64)); end if;
    select encode(sha256(convert_to(s.salt || v_address::text, 'UTF8')), 'hex') into v_visitor from private.contact_salt s where s.id = 1;
    delete from private.login_rate where created_at < now() - interval '5 minutes';
    if (select count(*) from private.login_rate where visitor = v_visitor) >= 30 then
      return jsonb_build_object('status', 'busy');
    end if;
    insert into private.login_rate (visitor) values (v_visitor);
  end if;

  perform pg_advisory_xact_lock(hashtextextended('login:' || v_email, 0));
  insert into private.login_attempts (email) values (v_email) on conflict (email) do nothing;
  select * into v_row from private.login_attempts where email = v_email;
  if v_row.locked_at is not null then return jsonb_build_object('status', 'locked'); end if;

  select u.id, u.encrypted_password into v_user, v_hash from auth.users u
    where lower(u.email) = v_email and u.deleted_at is null and not u.is_sso_user limit 1;
  -- Compare against a throw-away hash when there is no account, so the answer takes about as long.
  v_ok := extensions.crypt(p_password, coalesce(nullif(v_hash, ''), '$2a$10$abcdefghijklmnopqrstuu')) = v_hash;

  if coalesce(v_ok, false) then
    update private.login_attempts set fails = 0, ticket_until = now() + interval '2 minutes', updated_at = now() where email = v_email;
    return jsonb_build_object('status', 'ok');
  end if;

  update private.login_attempts set fails = fails + 1, updated_at = now(),
    locked_at = case when fails + 1 >= 5 then now() end
    where email = v_email returning * into v_row;
  if v_row.locked_at is null then
    return jsonb_build_object('status', 'invalid', 'remaining', 5 - v_row.fails);
  end if;
  if v_user is not null then
    perform set_config('ip.system', '1', true);
    update public.profiles set locked_at = v_row.locked_at where id = v_user;
    perform set_config('ip.system', '', true);
    insert into public.admin_log (actor, action, target) values (null, 'account.locked', v_user::text);
  end if;
  return jsonb_build_object('status', 'locked');
end;
$$;
revoke all on function public.login_check(text, text) from public;
grant execute on function public.login_check(text, text) to anon, authenticated;

-- Runs inside Supabase Auth each time a session is issued. Password sign-ins need a fresh login_check() and an unlocked account.
-- Sessions already open, and links from password-reset emails, keep working.
create or replace function public.login_token_hook(event jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := (event ->> 'user_id')::uuid;
  v_email text;
begin
  if event ->> 'authentication_method' is distinct from 'password' then return event; end if;
  if exists (select 1 from public.profiles p where p.id = v_user and p.locked_at is not null) then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Account locked'));
  end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_user;
  update private.login_attempts set ticket_until = null
    where email = v_email and locked_at is null and ticket_until > now();
  if not found then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Login check required'));
  end if;
  return event;
end;
$$;
revoke all on function public.login_token_hook(jsonb) from public, anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.login_token_hook(jsonb) to supabase_auth_admin;

-- Choosing a new password (reset email or profile page) unlocks the account.
create or replace function public.password_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('ip.system', '1', true);
  update public.profiles set locked_at = null, must_change_password = false
    where id = new.id and (locked_at is not null or must_change_password);
  perform set_config('ip.system', '', true);
  delete from private.login_attempts where email = lower(new.email);
  return null;
end;
$$;
revoke all on function public.password_changed() from public, anon, authenticated;
drop trigger if exists password_changed on auth.users;
create trigger password_changed after update of encrypted_password on auth.users
  for each row when (new.encrypted_password is distinct from old.encrypted_password) execute function public.password_changed();

-- Admin: unlock. The user must choose a new password right after the next sign-in.
create or replace function public.admin_unlock_user(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  perform set_config('ip.system', '1', true);
  update public.profiles set locked_at = null, must_change_password = true where id = p_user and locked_at is not null;
  if not found then raise exception 'Account is not locked'; end if;
  perform set_config('ip.system', '', true);
  delete from private.login_attempts where email = (select lower(u.email) from auth.users u where u.id = p_user);
  insert into public.admin_log (actor, action, target) values (auth.uid(), 'account.unlocked', p_user::text);
end;
$$;

-- Admin: set a temporary password. Signs the user out everywhere, unlocks, and forces a new password at the next sign-in.
create or replace function public.admin_set_password(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user = auth.uid() then raise exception 'Use the profile page'; end if;
  if length(coalesce(p_password, '')) not between 8 and 72 or p_password !~ '[A-Za-z]' or p_password !~ '\d' or p_password ~ '\s' then
    raise exception 'Password should be at least 8 characters';
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), updated_at = now()
    where id = p_user and deleted_at is null;
  if not found then raise exception 'User not found'; end if;
  delete from auth.sessions where user_id = p_user;
  perform set_config('ip.system', '1', true);
  update public.profiles set locked_at = null, must_change_password = true where id = p_user;
  perform set_config('ip.system', '', true);
  insert into public.admin_log (actor, action, target) values (auth.uid(), 'account.password_set', p_user::text);
end;
$$;
revoke all on function public.admin_unlock_user(uuid), public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_unlock_user(uuid), public.admin_set_password(uuid, text) to authenticated;

select cron.schedule('login-rate-cleanup', '*/15 * * * *',
  $$delete from private.login_rate where created_at < now() - interval '5 minutes';
    delete from private.login_attempts a where a.updated_at < now() - interval '1 day'
      and not exists (select 1 from public.profiles p where lower(p.email) = a.email)$$);

commit;
