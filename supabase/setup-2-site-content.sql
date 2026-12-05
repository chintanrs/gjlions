-- GJ Lions CC — part 2: gallery, site notice, sponsors, fixtures
-- Run once in Supabase → SQL Editor → New query → Run.
-- Safe to run again: nothing is duplicated or deleted.
-- Same rule as the squad: anyone can view, only the logged-in admin can change.

-- 1. Site settings (the banner notice and similar one-line texts) ------------
create table if not exists public.site_settings (
  key         text primary key,
  value       text not null default '',
  updated_at  timestamptz not null default now()
);
drop trigger if exists site_settings_touch on public.site_settings;
create trigger site_settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();

insert into public.site_settings (key, value) values
  ('notice',      'Season 2 starts June 2027'),
  ('notice_on',   'true'),
  ('contact_email','gjlionscc@gmail.com')
on conflict (key) do nothing;

-- 2. Gallery (photos in storage, videos as YouTube links) --------------------
create table if not exists public.gallery_items (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('photo','video')),
  photo_path   text,              -- file in the site-media bucket (photos)
  youtube_url  text,              -- full YouTube link (videos)
  caption      text,
  taken_on     date,
  sort_order   int  not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check ((kind = 'photo' and photo_path is not null)
      or (kind = 'video' and youtube_url is not null))
);
drop trigger if exists gallery_touch on public.gallery_items;
create trigger gallery_touch before update on public.gallery_items
  for each row execute function public.touch_updated_at();

-- 3. Sponsors ----------------------------------------------------------------
create table if not exists public.sponsors (
  id          uuid primary key default gen_random_uuid(),
  name        text,
  logo_path   text not null,      -- 'assets/…' = file in the website repo,
                                  -- anything else = file in the site-media bucket
  website_url text,
  sort_order  int  not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (logo_path)
);
drop trigger if exists sponsors_touch on public.sponsors;
create trigger sponsors_touch before update on public.sponsors
  for each row execute function public.touch_updated_at();

insert into public.sponsors (name, logo_path, website_url, sort_order) values
  ('Pure Alignment Chiropractic', 'assets/images/sponsors/s1.png', 'https://purealignmentchiropractic.ca/', 1),
  (null,                          'assets/images/sponsors/s2.png', null,                                   2),
  ('SayHome Canada',              'assets/images/sponsors/s3.png', 'https://sayhomecanada.com/',           3),
  (null,                          'assets/images/sponsors/s4.png', null,                                   4)
on conflict (logo_path) do nothing;

-- 4. Fixtures (upcoming games; results still come from CricHeroes) -----------
create table if not exists public.fixtures (
  id          uuid primary key default gen_random_uuid(),
  match_date  date not null,
  start_time  text,               -- e.g. '10:00 AM'
  opponent    text not null,
  tournament  text,
  ground      text,
  city        text,
  overs       int,
  notes       text,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
drop trigger if exists fixtures_touch on public.fixtures;
create trigger fixtures_touch before update on public.fixtures
  for each row execute function public.touch_updated_at();

-- 5. Who can do what ---------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['site_settings','gallery_items','sponsors','fixtures'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Anyone can view" on public.%I', t);
    execute format('create policy "Anyone can view" on public.%I for select using (true)', t);
    execute format('drop policy if exists "Admin can add" on public.%I', t);
    execute format('create policy "Admin can add" on public.%I for insert to authenticated with check (true)', t);
    execute format('drop policy if exists "Admin can edit" on public.%I', t);
    execute format('create policy "Admin can edit" on public.%I for update to authenticated using (true) with check (true)', t);
    execute format('drop policy if exists "Admin can delete" on public.%I', t);
    execute format('create policy "Admin can delete" on public.%I for delete to authenticated using (true)', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- 6. Storage for gallery photos and sponsor logos -----------------------------
-- Photos up to 8 MB (the admin page shrinks them before upload anyway).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 8388608,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Anyone can view site media" on storage.objects;
create policy "Anyone can view site media" on storage.objects
  for select using (bucket_id = 'site-media');
drop policy if exists "Admin can upload site media" on storage.objects;
create policy "Admin can upload site media" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media');
drop policy if exists "Admin can replace site media" on storage.objects;
create policy "Admin can replace site media" on storage.objects
  for update to authenticated using (bucket_id = 'site-media');
drop policy if exists "Admin can delete site media" on storage.objects;
create policy "Admin can delete site media" on storage.objects
  for delete to authenticated using (bucket_id = 'site-media');
