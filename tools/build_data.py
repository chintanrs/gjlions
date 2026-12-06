"""Turn the raw CricHeroes extracts into the site's data files.

Input (made in the browser from CricHeroes scorecards):
  matches_raw.txt  one line per match, fields joined with "~"
  players_raw.txt  one line per player per scope (A = club, L = GJ Lions CC, T = GJ Titans)
Output:
  public/data/matches.json, public/data/stats.json
Usage: python3 tools/build_data.py RAW_DIR
"""
import json, re, sys, datetime, pathlib

RAW = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
OUT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'data'
BASE = 'https://cricheroes.com'
TEAMS = {
    'lions': {'id': 13942355, 'name': 'GJ Lions CC', 'url': BASE + '/team-profile/13942355/gj-lions-cc/profile'},
    'titans': {'id': 13257354, 'name': 'GJ Titans', 'url': BASE + '/team-profile/13257354/gj-titans/profile',
               'note': 'Former club name; matches count towards GJ Lions CC.'},
}
CLUB = {'L': 'lions', 'T': 'titans', 'A': 'all'}
# Fallback squad (CricHeroes player id -> slug). The live squad, names and order come from Supabase.
SQUAD = {
    21554419: 'parshav-shah', 9501795: 'aarjav-desai', 33298701: 'alay-jha', 351768: 'ankit',
    48209455: 'anup-ahir', 50451495: 'chintan-samosawala', 50126466: 'darshan-morodiya',
    49808932: 'deep-bhatt', 30576031: 'harsh-arbastani', 53314494: 'harsh-jain', 50128479: 'jaitra-rewar',
    33298731: 'jay-gandhi', 23449778: 'kardam-shah', 30574962: 'neel-damani', 19866513: 'parth-shah',
    50142338: 'robin-joshi', 48173776: 'ronak-swaraj', 23010572: 'shreeji-patel', 50126885: 'swapnil-patel',
    48173715: 'tapasvi', 33331661: 'viral-rupani', 33331905: 'chaitanya-jain',
}


def tidy(name):
    name = re.sub(r'\s+', ' ', name).strip()
    if name.isupper() or name.islower() or any(w.islower() for w in name.split()):
        name = ' '.join(w[:1].upper() + w[1:].lower() for w in name.split())
    return name


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def score(s):
    out = []
    for part in filter(None, s.split('&')):
        m = re.match(r'(\d+)/(\d+)\(([\d.]+)\)', part)
        if m:
            out.append({'runs': int(m[1]), 'wickets': int(m[2]), 'overs': m[3]})
    return out


def overs(balls):
    return f'{balls // 6}.{balls % 6}' if balls % 6 else str(balls // 6)


def matches():
    rows = []
    for line in (RAW / 'matches_raw.txt').read_text().splitlines():
        f = line.split('~')
        club, mid, date, opp, tour, rnd, ground, city, ovs, result, winner, win_by, toss, ours, theirs, first, path = f
        res = result.lower()
        if res == 'resulted':
            status = 'won' if winner.lower().startswith(TEAMS[CLUB[club]]['name'].lower()) else 'lost'
            text = f'{winner} won by {win_by}'
        else:
            status, text = 'no-result', f'Abandoned ({win_by})' if win_by else 'Abandoned'
        rows.append({
            'id': int(mid), 'club': CLUB[club], 'date': date + ':00Z', 'opponent': opp.strip(),
            'tournament': re.sub(r'\s+', ' ', tour).strip() or 'Friendly', 'stage': rnd.strip() or None,
            'ground': ground.strip(), 'city': city.strip(), 'overs': int(ovs), 'status': status,
            'result': text, 'toss': toss.strip(), 'battedFirst': first == 'B',
            'score': score(ours), 'opponentScore': score(theirs),
            'scorecardUrl': f'{BASE}/scorecard/{path}/scorecard',
        })
    rows.sort(key=lambda r: r['date'], reverse=True)
    return rows


def record(ms, club_name_re):
    r = {'matches': len(ms), 'won': 0, 'lost': 0, 'noResult': 0, 'tossWon': 0, 'batFirst': 0, 'fieldFirst': 0}
    for m in ms:
        r[{'won': 'won', 'lost': 'lost'}.get(m['status'], 'noResult')] += 1
        if re.match(club_name_re, m['toss'], re.I):
            r['tossWon'] += 1
            r['batFirst' if 'bat' in m['toss'].lower() else 'fieldFirst'] += 1
    decided = r['matches'] - r['noResult']
    r['winPct'] = round(100 * r['won'] / r['matches'], 1) if r['matches'] else 0
    r['winPctDecided'] = round(100 * r['won'] / decided, 1) if decided else 0
    return r


def block(v):
    (m, inn, no, runs, balls, hs, hsno, fours, sixes, t30, t50, ducks,
     bb, br, bw, bm, b3, bestw, bestr, ct, st, ro) = v
    outs = inn - no
    return {
        'matches': m,
        'batting': {'innings': inn, 'notOuts': no, 'runs': runs, 'balls': balls,
                    'highest': hs, 'highestNotOut': bool(hsno), 'fours': fours, 'sixes': sixes,
                    'thirties': t30, 'fifties': t50, 'ducks': ducks,
                    'average': round(runs / outs, 2) if outs else None,
                    'strikeRate': round(100 * runs / balls, 2) if balls else None},
        'bowling': {'balls': bb, 'overs': overs(bb), 'runs': br, 'wickets': bw, 'maidens': bm,
                    'threeWickets': b3, 'best': f'{bestw}/{bestr}' if bw else None,
                    'economy': round(br / (bb / 6), 2) if bb else None,
                    'average': round(br / bw, 2) if bw else None},
        'fielding': {'catches': ct, 'stumpings': st, 'runOuts': ro},
    }


def players():
    by = {}
    for line in (RAW / 'players_raw.txt').read_text().splitlines():
        f = line.split('~')
        pid, name = int(f[1]), tidy(f[2])
        p = by.setdefault(pid, {'id': pid, 'name': name, 'inSquad': pid in SQUAD,
                                'cricheroesUrl': f'{BASE}/player-profile/{pid}/{SQUAD.get(pid, slug(name))}/matches',
                                'stats': {}})
        p['stats'][CLUB[f[0]]] = block(list(map(int, f[3:])))
    return sorted(by.values(), key=lambda p: (not p['inSquad'], -p['stats']['all']['batting']['runs']))


def player_matches(ms):
    """Match-by-match batting and bowling lines per player (completed matches only), newest first.
    Source: raw/player_matches_raw.txt, one line per player per match:
    mid~pid~batInn~pos~runs~balls~4s~6s~out~bowlInn~balls~runs~wkts~maidens~ct~st~ro
    out = NO (not out), C, B, LBW, ST, RO, HW, RT (retired), O (other), DNB (did not bat)."""
    path = RAW / 'player_matches_raw.txt'
    if not path.exists():
        return {}
    by_id = {str(m['id']): m for m in ms}
    out = {}
    for line in path.read_text().splitlines():
        if not line or line.startswith('#'):
            continue
        mid, pid, bi, pos, r, b, f4, s6, how, wi, bb, br, w, md, ct, st, ro = line.split('~')
        m = by_id.get(mid)
        if not m or m['status'] == 'no-result':
            continue
        e = {'m': int(mid), 'd': m['date'][:10], 'opp': m['opponent'], 'res': m['status'][0].upper()}
        if how != 'DNB':
            e['bat'] = {'pos': int(pos), 'r': int(r), 'b': int(b), '4s': int(f4), '6s': int(s6), 'out': how}
        if wi:
            e['bowl'] = {'b': int(bb), 'r': int(br), 'w': int(w), 'm': int(md)}
        if int(ct or 0) or int(st or 0):
            e['ct'] = int(ct or 0) + int(st or 0)  # catches + stumpings (per-match fielding is close, not exact)
        out.setdefault(pid, []).append(e)
    for v in out.values():
        v.sort(key=lambda e: e['d'], reverse=True)
    return out


def main():
    ms = matches()
    ps = players()
    now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()
    lions = [m for m in ms if m['club'] == 'lions']
    titans = [m for m in ms if m['club'] == 'titans']
    stats = {
        'updated': now,
        'source': 'Calculated from CricHeroes scorecards (completed matches only).',
        'teams': {
            'lions': {**TEAMS['lions'], 'record': record(lions, r'GJ Lions')},
            'titans': {**TEAMS['titans'], 'record': record(titans, r'GJ Titans')},
            'all': {'name': 'GJ Lions CC (incl. GJ Titans)', 'record': record(ms, r'GJ (Lions|Titans)')},
        },
        'players': ps,
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'matches.json').write_text(json.dumps({'updated': now, 'items': ms}, indent=2, ensure_ascii=False) + '\n')
    (OUT / 'stats.json').write_text(json.dumps(stats, indent=2, ensure_ascii=False) + '\n')
    pm = player_matches(ms)
    (OUT / 'player-matches.json').write_text(json.dumps({'updated': now, 'players': pm}, separators=(',', ':'), ensure_ascii=False) + '\n')
    print(sum(len(v) for v in pm.values()), 'player-match lines for', len(pm), 'players')
    for k, t in stats['teams'].items():
        print(k, t['record'])
    print(len(ms), 'matches,', len(ps), 'players,', sum(p['inSquad'] for p in ps), 'in squad')


if __name__ == '__main__':
    main()
