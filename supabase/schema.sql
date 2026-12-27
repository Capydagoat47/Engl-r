-- Run this in the Supabase SQL editor before enabling account sign-up.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'teacher', 'admin', 'owner')),
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists account_status text not null default 'active';
alter table public.profiles drop constraint if exists profiles_account_status_check;
alter table public.profiles add constraint profiles_account_status_check
  check (account_status in ('active', 'banned'));

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('student', 'teacher', 'admin', 'owner'));

alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('admin', 'owner')
  );
$$;
revoke all on function public.current_user_is_admin() from public;
grant execute on function public.current_user_is_admin() to authenticated;

create or replace function public.current_user_is_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'teacher'
  );
$$;
revoke all on function public.current_user_is_teacher() from public;
grant execute on function public.current_user_is_teacher() to authenticated;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select public.current_user_is_admin()));

drop policy if exists "Teachers can read student profiles" on public.profiles;
create policy "Teachers can read student profiles"
  on public.profiles for select to authenticated
  using (role = 'student' and (select public.current_user_is_teacher()));

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
  on public.profiles for update to authenticated
  using ((select public.current_user_is_admin()))
  with check ((select public.current_user_is_admin()));

create table if not exists public.moderation_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('warning', 'kick')),
  message text not null,
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz
);
alter table public.moderation_notices enable row level security;
grant select, update on public.moderation_notices to authenticated;
drop policy if exists "Users can read their notices and admins can read all" on public.moderation_notices;
create policy "Users can read their notices and admins can read all"
  on public.moderation_notices for select to authenticated
  using ((select auth.uid()) = user_id or (select public.current_user_is_admin()));
drop policy if exists "Users can acknowledge their notices and admins can update all" on public.moderation_notices;
create policy "Users can acknowledge their notices and admins can update all"
  on public.moderation_notices for update to authenticated
  using ((select auth.uid()) = user_id or (select public.current_user_is_admin()))
  with check ((select auth.uid()) = user_id or (select public.current_user_is_admin()));

create or replace function public.create_student_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'student'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_student_profile();

-- Owner/teacher/admin roles must be assigned by a trusted administrator in SQL.
-- Promote the first admin after they sign up:
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'owner@example.com');
-- Example after a person signs up:
-- update public.profiles set role = 'teacher'
-- where id = (select id from auth.users where email = 'teacher@example.com');
