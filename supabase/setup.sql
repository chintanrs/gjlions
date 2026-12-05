-- GJ Lions CC website: one-time setup.
-- Paste all of this into Supabase > SQL Editor > New query, then press Run.
-- Safe to run more than once.

-- 1. Squad table -------------------------------------------------------------
create table if not exists public.players (
  id             uuid primary key default gen_random_uuid(),
  cricheroes_id  bigint unique,            -- links the player to their CricHeroes stats
  name           text not null,
  role           text,                     -- Batsman / Bowler / Allrounder / Wicketkeeper
  batting_style  text,
  bowling_style  text,
  bio            text,
  shirt_number   int,
  is_captain     boolean not null default false,
  is_vice_captain boolean not null default false,
  is_keeper      boolean not null default false,
  photo_path     text,                     -- file name in the player-photos bucket
  sort_order     int not null default 100,
  active         boolean not null default true,  -- false = removed from the squad page
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists players_touch on public.players;
create trigger players_touch before update on public.players
  for each row execute function public.touch_updated_at();

-- 2. Who can do what: everyone can read, only the logged-in admin can change ---
alter table public.players enable row level security;
drop policy if exists "Anyone can view players" on public.players;
create policy "Anyone can view players" on public.players
  for select using (true);
drop policy if exists "Admin can add players" on public.players;
create policy "Admin can add players" on public.players
  for insert to authenticated with check (true);
drop policy if exists "Admin can edit players" on public.players;
create policy "Admin can edit players" on public.players
  for update to authenticated using (true) with check (true);
drop policy if exists "Admin can delete players" on public.players;
create policy "Admin can delete players" on public.players
  for delete to authenticated using (true);

-- Table access (newer Supabase projects don't grant this automatically;
-- the row-level security rules above still decide what each role may do).
grant usage on schema public to anon, authenticated;
grant select on public.players to anon, authenticated;
grant insert, update, delete on public.players to authenticated;

-- 3. Photo storage -----------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-photos', 'player-photos', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Anyone can view player photos" on storage.objects;
create policy "Anyone can view player photos" on storage.objects
  for select using (bucket_id = 'player-photos');
drop policy if exists "Admin can upload player photos" on storage.objects;
create policy "Admin can upload player photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'player-photos');
drop policy if exists "Admin can replace player photos" on storage.objects;
create policy "Admin can replace player photos" on storage.objects
  for update to authenticated using (bucket_id = 'player-photos');
drop policy if exists "Admin can delete player photos" on storage.objects;
create policy "Admin can delete player photos" on storage.objects
  for delete to authenticated using (bucket_id = 'player-photos');

-- 4. The current squad (22 players) -----------------------------------------
insert into public.players (cricheroes_id, name, role, batting_style, bowling_style, bio, sort_order) values
  (49808932, 'Deep Bhatt', 'Batsman', 'Right Handed Bat', 'Right Arm Medium', 'Powerplay specialist known for aggressive starts and boundary hitting.', 1),
  (50126466, 'Darshan Morodiya', 'Batsman', 'Right Handed Bat', 'Right Arm Offbreak', 'A specialist batter focused on scoring runs and building innings with consistency and control.', 2),
  (50126885, 'Swapnil Patel', 'Allrounder', 'Left Handed Bat', 'Right Arm Medium', 'A reliable scorer who balances defence with calculated aggression.', 3),
  (33331905, 'Chaitanya Jain', 'Batsman', 'Left Handed Bat', 'Left Arm Medium', 'Focused on maximizing scoring opportunities and converting starts into big runs.', 4),
  (48209455, 'Anup Ahir', 'Allrounder', 'Right Handed Bat', 'Right Arm Medium', 'Balances the team by delivering impact in multiple aspects of the game.', 5),
  (33298731, 'Jay Gandhi', 'Batsman', 'Right Handed Bat', 'Right Arm Medium', 'Enhances team balance with reliable batting and effective fielding.', 6),
  (50451495, 'Chintan Samosawala', 'Allrounder', 'Right Handed Bat', 'Right Arm Offbreak', 'The on field leader who guides the team tactically and mentally.', 7),
  (33331661, 'Viral Rupani', 'Allrounder', 'Right Handed Bat', 'Right Arm Legbreak', 'A run machine who adapts to match situations and keeps the scoreboard moving.', 8),
  (48173776, 'Ronak Swaraj', 'Allrounder', 'Right Handed Bat', 'Right Arm Medium', 'Anchors the team’s innings by rotating strike and forming crucial partnerships.', 9),
  (21554419, 'Parshav Shah', 'Allrounder', 'Right Handed Bat', 'Right Arm Medium', 'Balances the team by delivering impact in multiple aspects of the game.', 10),
  (50128479, 'Jaitra Rewar', 'Bowler', 'Right Handed Bat', 'Right Arm Fast-Medium', 'Masters variations and line and length to outsmart opponents.', 11),
  (33298701, 'Alay Jha', 'Allrounder', 'Right Handed Bat', 'Right Arm Medium', 'Consistent performer contributing across all phases of the game.', 12),
  (48173715, 'Tapasvi', 'Allrounder', 'Right Handed Bat', 'Right Arm Medium', 'Adds depth to the squad with dual skills and consistent contributions.', 13),
  (30574962, 'Neel Damani', 'Bowler', 'Right Handed Bat', 'Right Arm Fast-Medium', 'Steps up with bat or ball depending on the team’s needs.', 14),
  (23010572, 'Shreeji Patel', 'Bowler', 'Right Handed Bat', 'Left Arm Rightbreak', 'A strike weapon capable of turning the game with wickets.', 15),
  (50142338, 'Robin Joshi', 'Bowler', 'Right Handed Bat', 'Right Arm Fast-Medium', 'Delivers key breakthroughs in crucial match situations.', 16),
  (19866513, 'Parth Shah', 'Bowler', 'Right Handed Bat', 'Right Arm Fast-Medium', 'A dependable performer trusted to deliver in key overs.', 17),
  (9501795, 'Aarjav Desai', null, null, null, null, 18),
  (23449778, 'Kardam Shah', null, null, null, null, 19),
  (30576031, 'Harsh Arbastani', null, null, null, null, 20),
  (53314494, 'Harsh Jain', null, null, null, null, 21),
  (351768, 'Ankit', null, null, null, null, 22)
on conflict (cricheroes_id) do nothing;

select count(*) as players_in_squad from public.players where active;
