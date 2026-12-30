-- Apply once to an existing FaceBridge Supabase project.
-- It keeps the auth-linked public.users table and adds university student data.
begin;

alter table public.users
  add column if not exists major text,
  add column if not exists academic_year text,
  add column if not exists roll_no text,
  add column if not exists gender text;
create unique index if not exists users_auth_user_id_key
  on public.users(auth_user_id)
  where auth_user_id is not null;

alter table public.users alter column role set default 'student';
alter table public.users drop constraint if exists users_role_check;
update public.users
set role = case role when 'admin' then 'student_affairs' when 'user' then 'student' else role end;
alter table public.users
  add constraint users_role_check check (role in ('student_affairs', 'student'));

alter table public.users drop constraint if exists users_major_check;
alter table public.users add constraint users_major_check check (major is null or major in ('CS', 'CT'));
alter table public.users drop constraint if exists users_academic_year_check;
alter table public.users add constraint users_academic_year_check check (
  academic_year is null or academic_year ~ '^[0-9]{4}-[0-9]{4}$'
);
alter table public.users drop constraint if exists users_roll_no_check;
alter table public.users add constraint users_roll_no_check check (
  roll_no is null or roll_no ~ '^STU\([0-9]{2}-[0-9]{2}\)-[0-9]{3}$'
);
alter table public.users drop constraint if exists users_gender_check;
alter table public.users add constraint users_gender_check check (gender is null or gender in ('male', 'female'));
alter table public.users drop constraint if exists users_roll_no_academic_year_check;
alter table public.users add constraint users_roll_no_academic_year_check check (
  roll_no is null or academic_year is null or (
    substring(roll_no from 5 for 2) = right(split_part(academic_year, '-', 1), 2)
    and substring(roll_no from 8 for 2) = right(split_part(academic_year, '-', 2), 2)
  )
);
create unique index if not exists users_roll_no_key on public.users(roll_no) where roll_no is not null;

create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title varchar(140) not null,
  body text not null,
  published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notices_published_created_idx on public.notices(published, created_at desc);
alter table public.notices enable row level security;

create or replace function public.create_public_user_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null then
    insert into public.users as existing_profile
      (name, email, auth_user_id, major, academic_year, roll_no, gender)
    values (
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
      new.email,
      new.id,
      case when new.raw_user_meta_data ->> 'major' in ('CS', 'CT') then new.raw_user_meta_data ->> 'major' else null end,
      case when new.raw_user_meta_data ->> 'academic_year' ~ '^[0-9]{4}-[0-9]{4}$' then new.raw_user_meta_data ->> 'academic_year' else null end,
      case when new.raw_user_meta_data ->> 'roll_no' ~ '^STU\([0-9]{2}-[0-9]{2}\)-[0-9]{3}$' then upper(new.raw_user_meta_data ->> 'roll_no') else null end,
      case when new.raw_user_meta_data ->> 'gender' in ('male', 'female') then new.raw_user_meta_data ->> 'gender' else null end
    )
    on conflict (email) do update
      set auth_user_id = coalesce(existing_profile.auth_user_id, excluded.auth_user_id),
          name = excluded.name,
          major = coalesce(excluded.major, existing_profile.major),
          academic_year = coalesce(excluded.academic_year, existing_profile.academic_year),
          roll_no = coalesce(excluded.roll_no, existing_profile.roll_no),
          gender = coalesce(excluded.gender, existing_profile.gender);
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_add_public_user on auth.users;
create trigger on_auth_user_created_add_public_user
  after insert on auth.users
  for each row execute function public.create_public_user_for_auth_user();

alter table public.users enable row level security;

drop policy if exists "Admins can create profiles" on public.users;
drop policy if exists "Student affairs can create student profiles" on public.users;
create policy "Student affairs can create student profiles"
  on public.users for insert to authenticated
  with check ((select public.is_admin()) and auth_user_id is null and role = 'student');

drop policy if exists "Students and student affairs can read notices" on public.notices;
drop policy if exists "Student affairs can publish notices" on public.notices;
drop policy if exists "Student affairs can update notices" on public.notices;
drop policy if exists "Student affairs can delete notices" on public.notices;
create policy "Students and student affairs can read notices"
  on public.notices for select to authenticated
  using (published or (select public.is_admin()));
create policy "Student affairs can publish notices"
  on public.notices for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));
create policy "Student affairs can update notices"
  on public.notices for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Student affairs can delete notices"
  on public.notices for delete to authenticated
  using ((select public.is_admin()));
revoke all on public.notices from public, anon, authenticated;
grant all on public.notices to service_role;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users as profile
    where profile.auth_user_id = (select auth.uid())
      and profile.role = 'student_affairs'
  );
$$;

create or replace function public.set_user_role(target_user_id uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  affairs_count integer;
begin
  if not public.is_admin() then
    raise exception 'Only student affairs staff can change access roles' using errcode = '42501';
  end if;
  if new_role not in ('student_affairs', 'student') then
    raise exception 'Role must be student_affairs or student' using errcode = '22023';
  end if;
  if new_role = 'student' then
    select count(*) into affairs_count from public.users where role = 'student_affairs';
    if affairs_count <= 1 and exists (
      select 1 from public.users where auth_user_id = target_user_id and role = 'student_affairs'
    ) then
      raise exception 'The last student affairs account cannot be demoted' using errcode = '23514';
    end if;
  end if;
  update public.users set role = new_role where auth_user_id = target_user_id;
  if not found then raise exception 'Auth user profile was not found' using errcode = 'P0002'; end if;
end;
$$;

revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
commit;
