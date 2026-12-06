# Scouting reports (player bios) written from the 2026 season stats. Keyed by CricHeroes player id.
REPORTS = {
49808932: "Our powerplay enforcer at the top of the order. Deep led the club with 549 runs and 48 sixes in 2026, and his 89 off 42 balls against Spartans SSC was the innings of the season. He chips in with the ball too, with 21 wickets, and eight Player of the Match awards put him top of the MVP standings.",
50126466: "A top-order batter who opens or bats at three. Darshan's best knock of the season was a quick 31 off 15 balls, and he brings a calm approach at the start of an innings as he looks to turn good starts into big scores.",
50126885: "A left-handed middle-order batter who usually comes in at five or six. Swapnil gives the innings balance with sensible accumulation and well-timed boundaries, hitting 15 fours in 2026, and he can bowl medium pace when the team needs an extra option.",
33331905: "A top-order batter who opened the innings in both of his games for the Lions this season. Chaitanya is looking to build on those first outings and make his mark in 2027.",
48209455: "A genuine all-rounder who can change a game with bat or ball. Anup smashed 53 off 25 balls against Telugu Titans and took a season-best 4/18 against Malwa United, earning three Player of the Match awards in 2026.",
33298731: "The boundary specialist at number three. Jay hit more fours than anyone at the club, 53 of them, on his way to 430 runs, with a best of 65 off 32 balls. He backs it up with sharp work in the field, taking nine catches.",
50451495: "A leader on the field who helps guide the team tactically and keeps everyone focused. Chintan opened the batting in most of his 22 games this season, and he's a reliable fielder with seven catches who can bowl a few overs when needed.",
33331661: "Our wicketkeeper and the safest pair of hands at the club, with 47 catches, three stumpings and eight run-outs in 2026. Viral is also a dangerous middle-order batter: his unbeaten 76 against Gladiators was one of the knocks of the season, and he finished third in the MVP standings.",
48173776: "A gritty batter who values his wicket, rotates the strike and builds partnerships. Ronak is comfortable batting anywhere from the top of the order to the tail, and his best knock this season was 24 against Gladiators.",
21554419: "The club captain and a cool head at the end of an innings. Parshav finished not out 11 times in 2026, hit an unbeaten 54 against Bradford Dhurandhar, took 14 wickets and earned four Player of the Match awards, leading from the front.",
50128479: "A wicket-taking bowler who mixes up his lines and lengths to keep batters guessing. Jaitra took 20 wickets in 2026, including three hauls of three, with a best of 3/31 against Spartans SSC.",
33298701: "A big hitter in the lower order who clears the rope often, with 12 sixes on his way to 104 runs. When Alay bowls he keeps it tight, going at under seven an over, and he's a safe catcher in the field.",
48173715: "A handy all-rounder who adds depth with both bat and ball. Tapasvi's best innings was 36 against City View Royals, and his best spell was 2/12 against Bradford Dhurandhar.",
30574962: "A bowler who can also do a job with the bat, Neel steps up whenever the team needs him. His best spell was 3/30 against Telugu Titans, and he's a useful hitter in the lower order.",
23010572: "A strike bowler and a dangerous hitter down the order. Shreeji took 13 wickets with a best of 3/15 against Champlain, smashed 35 off just 11 balls against Telugu Titans, and picked up two Player of the Match awards in 2026.",
50142338: "One of our main wicket-takers. Robin shared the club lead with 21 wickets in 2026, including three hauls of three, took 12 catches in the field and finished fourth in the MVP standings.",
19866513: "A dependable option trusted to bowl key overs. Parth took 10 wickets this season and adds useful runs in the middle and lower order.",
9501795: "One of the most complete players in the side. Aarjav scored 406 runs at an average of 40.6 and a strike rate of 177, the best at the club, and took 16 wickets with a best of 3/9. Four Player of the Match awards put him second in the MVP standings.",
23449778: "Our most economical bowler, conceding just over eight an over across 33 overs. Kardam's 6/23 against Apex Predators was the best bowling of the season, and he took 18 wickets in only 12 games.",
30576031: "A clean striker who bats in the top order. Harsh hit 21 sixes and struck at 158 in 2026, and his unbeaten 56 off 28 balls against Spartans SSC was a standout knock.",
53314494: "A bowler who made an impact quickly, with 11 wickets in just eight games. Harsh's best figures were 4/23, and he picked up a Player of the Match award in his first season with the Lions.",
351768: "Made his mark in only two games for the Lions: Ankit took 3/13 against Aditya Team and has a top score of 17 not out. A useful all-round option with bat and ball.",
}

if __name__ == '__main__':
    import json, pathlib
    root = pathlib.Path(__file__).resolve().parent.parent
    # SQL for Supabase (run once in the SQL editor) + the bundled fallback squad
    q = lambda s: "'" + s.replace("'", "''") + "'"
    sql = ['-- New scouting reports (player bios) written from the 2026 stats. Run once in Supabase → SQL Editor.']
    sql += [f'update public.players set bio = {q(t)} where cricheroes_id = {cid};' for cid, t in REPORTS.items()]
    (root / 'supabase/update-player-bios.sql').write_text('\n'.join(sql) + '\n')
    p = root / 'src/data/squad-fallback.json'
    squad = json.loads(p.read_text())
    n = 0
    for pl in squad:
        if pl.get('cricheroes_id') in REPORTS:
            pl['bio'] = REPORTS[pl['cricheroes_id']]; n += 1
    p.write_text(json.dumps(squad, indent=1, ensure_ascii=False) + '\n')
    print('sql + fallback updated for', n, 'players')
