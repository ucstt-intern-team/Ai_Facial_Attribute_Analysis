-- Apply this once in the Supabase SQL Editor.
-- Device IDs are accessed only by authenticated Next.js API routes using the
-- service role. No browser role receives direct table access.
create table if not exists public.notification_devices (
  fid text not null check (length(fid) between 10 and 256),
  origin text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (fid, origin)
);

create index if not exists notification_devices_user_id_idx
  on public.notification_devices(user_id);
create index if not exists notification_devices_origin_idx
  on public.notification_devices(origin);

alter table public.notification_devices enable row level security;
revoke all on table public.notification_devices from anon, authenticated;
grant all on table public.notification_devices to service_role;
