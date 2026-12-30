-- Apply once in Supabase SQL Editor after deploying the SSRS code changes.
begin;

-- A published notice creates one personal notification per signed-in user.
alter table public.notifications
  drop constraint if exists notifications_category_check;
alter table public.notifications
  add constraint notifications_category_check
  check (category in ('security', 'workspace', 'notice'));

-- Keep one Firebase destination per browser origin. This prevents a push
-- created on localhost from also appearing on the ngrok deployment (and vice versa).
alter table public.notification_devices
  add column if not exists origin text;
update public.notification_devices
  set origin = 'legacy'
  where origin is null or btrim(origin) = '';
alter table public.notification_devices
  alter column origin set default 'legacy',
  alter column origin set not null;
alter table public.notification_devices
  drop constraint if exists notification_devices_pkey;
alter table public.notification_devices
  add constraint notification_devices_pkey primary key (fid, origin);
create index if not exists notification_devices_origin_idx
  on public.notification_devices(origin);

-- Let each signed-in user receive live notice-feed updates.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;

-- Remove the old profile and recognition buckets only when they contain no
-- objects. Existing images are kept intact; export/migrate them, then rerun this
-- file to remove the now-empty buckets.
do $$
begin
  if exists (
    select 1 from storage.objects
    where bucket_id in ('avatars', 'recognition-images')
  ) then
    raise notice 'Legacy avatars/recognition-images buckets still contain files; they were kept to prevent data loss.';
  else
    execute 'drop policy if exists "Users can read their own recognition images" on storage.objects';
    execute 'drop policy if exists "Users can upload their own recognition images" on storage.objects';
    execute 'drop policy if exists "Users can delete their own recognition images" on storage.objects';
    execute 'drop policy if exists "Users can read their own avatar files" on storage.objects';
    execute 'drop policy if exists "Users can upload their own avatar files" on storage.objects';
    execute 'drop policy if exists "Users can update their own avatar files" on storage.objects';
    execute 'drop policy if exists "Users can delete their own avatar files" on storage.objects';
    delete from storage.buckets where id in ('avatars', 'recognition-images');
  end if;
end;
$$;

commit;
