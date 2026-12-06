# Stats data

`public/data/stats.json` and `public/data/matches.json` are built from CricHeroes scorecards for
GJ Lions CC (team 13942355) and the club's former name, GJ Titans (team 13257354).

- Every completed match's scorecard is read, then batting, bowling and fielding are added up per player.
- Abandoned / no-result matches count in the team record but not in player stats (same as CricHeroes).
- `stats.json` has three scopes per player: `all` (club total), `lions` and `titans`.

To rebuild after a new extract: `python3 tools/build_data.py tools/raw`

## Match-by-match lines (player form, charts, milestones)

`raw/player_matches_raw.txt` holds one line per player per match:
`mid~pid~batInn~pos~runs~balls~4s~6s~out~bowlInn~balls~runs~wkts~maidens~ct~st~ro`
(`out` = NO, C, B, LBW, ST, RO, HW, RT, O or DNB). The weekly update appends the new
matches' lines; `build_data.py` turns them into `public/data/player-matches.json`.
Season fielding totals still come from `players_raw.txt`.

## Link previews and app icons

After `build_data.py`, run `python3 tools/make_og.py`. It redraws the WhatsApp/iMessage preview
images in `public/og/` (one for the club, one per squad player, with the latest numbers) and the
home-screen app icons. `scripts/postbuild.mjs` then gives every page its own title, description,
preview image and canonical link, and writes `sitemap.xml`.
