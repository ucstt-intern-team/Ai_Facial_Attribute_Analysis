-- Apply this once in the Supabase SQL Editor.
-- Device IDs are accessed only by authenticated Next.js API routes using the
-- service role. No browser role receives direct table access.
create table if not exists public.notification_devices (
  fid text primary key check (length(fid) between 10 and 256),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notification_devices_user_id_idx
  on public.notification_devices(user_id);

alter table public.notification_devices enable row level security;
revoke all on table public.notification_devices from anon, authenticated;
-- Firebase web notification destinations. Only the server stores or reads these
-- Firebase Installation IDs; browser clients call the authenticated Next.js API.
create table if not exists public.notification_devices (
  fid text primary key check (char_length(fid) between 10 and 256),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notification_devices_user_id_idx
  on public.notification_devices(user_id);

alter table public.notification_devices enable row level security;
revoke all on table public.notification_devices from anon, authenticated;
grant all on table public.notification_devices to service_role;
