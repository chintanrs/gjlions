# Stats data

`public/data/stats.json` and `public/data/matches.json` are built from CricHeroes scorecards for
GJ Lions CC (team 13942355) and the club's former name, GJ Titans (team 13257354).

- Every completed match's scorecard is read, then batting, bowling and fielding are added up per player.
- Abandoned / no-result matches count in the team record but not in player stats (same as CricHeroes).
- `stats.json` has three scopes per player: `all` (club total), `lions` and `titans`.

To rebuild after a new extract: `python3 tools/build_data.py tools/raw`
