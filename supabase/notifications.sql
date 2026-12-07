-- Run once in the Supabase SQL Editor to enable in-app security and workspace alerts.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('security', 'workspace')),
  event_type text not null,
  title varchar(120) not null,
  message text not null,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "Read own notifications" on public.notifications;
create policy "Read own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Create own notifications" on public.notifications;
create policy "Create own notifications"
  on public.notifications for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Update own notification read state" on public.notifications;
create policy "Update own notification read state"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Delete own notifications" on public.notifications;
create policy "Delete own notifications"
  on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.notifications from public, anon;
grant select, insert, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
