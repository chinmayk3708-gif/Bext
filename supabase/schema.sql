-- ============================================================================
-- NexusAPK Portal — Complete Supabase Schema, Storage Buckets & RLS Policies
-- ============================================================================
-- INSTRUCTIONS:
-- 1. Create your Admin user in Supabase Dashboard -> Authentication -> Users:
--      Email: <YOUR_ADMIN_USERNAME>@admin.local  (e.g. hackerx_admin@admin.local)
--      Password: <YOUR_STRONG_PASSWORD>
--      Auto Confirm User: ON
-- 2. Replace 'hackerx_admin@admin.local' below if you changed ADMIN_USERNAME.
-- 3. Paste and run this entire script in the Supabase SQL Editor.
-- ============================================================================

-- 1. Helper function to check if the current JWT belongs strictly to your Admin account
create or replace function public.is_portal_admin()
returns boolean
language sql
stable
as $$
  select
    auth.role() = 'authenticated'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hackerx_admin@admin.local');
$$;

-- 2. Create the `apps` table
create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  developer text not null default 'Independent',
  category text not null check (category in ('Games', 'Tools', 'Mods', 'Apps')),
  version text not null,
  file_size_mb numeric not null default 0 check (file_size_mb >= 0),
  android_req text not null default 'Android 9+',
  downloads integer not null default 0 check (downloads >= 0),
  icon_url text not null default '',
  icon_storage_path text,
  screenshots jsonb not null default '[]'::jsonb,
  short_description text not null default '',
  description text not null default '',
  changelog text not null default '',
  apk_url text,
  apk_storage_path text,
  mediafire_url text,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Create the `site_settings` singleton table
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  site_name text not null default 'NexusAPK',
  tagline text not null default 'High-speed Android APKs, modded builds & next-gen mobile games.',
  logo_url text not null default '',
  hero_badge text not null default 'Verified Android Builds',
  hero_title text not null default 'Next-Gen Android APKs & Modded Releases',
  hero_subtitle text not null default 'Clean, fast-mirror Android games, performance tools, and unlocked mods.',
  announcement_enabled boolean not null default true,
  announcement_text text not null default 'All builds under 500 MB are free direct downloads. Subscribe on YouTube to unlock 500 MB+ AAA games and MediaFire mirrors.',
  primary_color text not null default '#8b5cf6',
  secondary_color text not null default '#3b82f6',
  cyan_color text not null default '#06b6d4',
  youtube_channel_url text not null default 'https://www.youtube.com/@HACKERX-v5?sub_confirmation=1',
  vip_gate_enabled boolean not null default true,
  free_size_limit_mb numeric not null default 500 check (free_size_limit_mb >= 0),
  vip_pin_enabled boolean not null default false,
  vip_pin_code text not null default 'HACKERX2026',
  vip_pass_duration text not null default '7d' check (vip_pass_duration in ('24h', '7d', 'permanent')),
  updated_at timestamptz not null default now()
);

-- Seed the default site_settings row (id = 1)
insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

-- 4. Safe public RPC to increment download counters without granting UPDATE on `apps`
create or replace function public.increment_app_downloads(target_app_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.apps
  set downloads = downloads + 1
  where id = target_app_id;
end;
$$;

grant execute on function public.increment_app_downloads(uuid) to anon, authenticated;

-- 5. Grant Schema & Table Privileges + Enable Row Level Security (RLS)
-- PostgreSQL requires table-level GRANTs before RLS policies are evaluated.
grant usage on schema public to anon, authenticated;
grant execute on function public.is_portal_admin() to anon, authenticated;

grant select on table public.apps to anon, authenticated;
grant insert, update, delete on table public.apps to authenticated;

grant select on table public.site_settings to anon, authenticated;
grant insert, update, delete on table public.site_settings to authenticated;

alter table public.apps enable row level security;
alter table public.site_settings enable row level security;

-- `apps` RLS Policies: Public Read-Only, Admin-Only Write/Update/Delete
drop policy if exists "Public can read apps" on public.apps;
create policy "Public can read apps"
  on public.apps for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert apps" on public.apps;
create policy "Admin can insert apps"
  on public.apps for insert
  to authenticated
  with check (public.is_portal_admin());

drop policy if exists "Admin can update apps" on public.apps;
create policy "Admin can update apps"
  on public.apps for update
  to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "Admin can delete apps" on public.apps;
create policy "Admin can delete apps"
  on public.apps for delete
  to authenticated
  using (public.is_portal_admin());

-- `site_settings` RLS Policies: Public Read-Only, Admin-Only Write/Update/Delete
drop policy if exists "Public can read site_settings" on public.site_settings;
create policy "Public can read site_settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert site_settings" on public.site_settings;
create policy "Admin can insert site_settings"
  on public.site_settings for insert
  to authenticated
  with check (public.is_portal_admin());

drop policy if exists "Admin can update site_settings" on public.site_settings;
create policy "Admin can update site_settings"
  on public.site_settings for update
  to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "Admin can delete site_settings" on public.site_settings;
create policy "Admin can delete site_settings"
  on public.site_settings for delete
  to authenticated
  using (public.is_portal_admin());

-- 6. Storage Buckets (`apks` and `icons`)
insert into storage.buckets (id, name, public)
values
  ('apks', 'apks', true),
  ('icons', 'icons', true)
on conflict (id) do update set public = excluded.public;

-- Storage RLS Policies: Public Read, Admin-Only Upload/Update/Delete
drop policy if exists "Public read apks and icons" on storage.objects;
create policy "Public read apks and icons"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('apks', 'icons'));

drop policy if exists "Admin upload apks and icons" on storage.objects;
create policy "Admin upload apks and icons"
  on storage.objects for insert
  to authenticated
  with check (bucket_id in ('apks', 'icons') and public.is_portal_admin());

drop policy if exists "Admin update apks and icons" on storage.objects;
create policy "Admin update apks and icons"
  on storage.objects for update
  to authenticated
  using (bucket_id in ('apks', 'icons') and public.is_portal_admin())
  with check (bucket_id in ('apks', 'icons') and public.is_portal_admin());

drop policy if exists "Admin delete apks and icons" on storage.objects;
create policy "Admin delete apks and icons"
  on storage.objects for delete
  to authenticated
  using (bucket_id in ('apks', 'icons') and public.is_portal_admin());
