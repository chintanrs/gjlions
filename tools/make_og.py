"""Link-preview images (WhatsApp, iMessage, Facebook...) and home-screen app icons.

    python3 tools/make_og.py

Writes public/og/*.png (1200x630: one for the club, one per squad player) and public/images/app-*.png.
Run it after tools/build_data.py so the player previews show the latest numbers.
Needs Pillow + fonttools, and node_modules (for the site's fonts)."""
import json, pathlib, re, unicodedata, tempfile
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
NAVY, DEEP, RED, RED_DARK, RED_SOFT, GOLD, CREAM, MIST, MUTED = '#132B45', '#0B1626', '#C8202F', '#A3192A', '#F05A64', '#DCA447', '#F5F2E9', '#C9D3DF', '#9FB0C4'

tmp = pathlib.Path(tempfile.mkdtemp())
def font(pkg, name):
    t = TTFont(ROOT / 'node_modules/@fontsource' / pkg / 'files' / name)
    t.flavor = None
    out = tmp / (name + '.ttf')
    t.save(out)
    return str(out)
DISPLAY = font('saira-condensed', 'saira-condensed-latin-900-normal.woff')
BOLD = font('manrope', 'manrope-latin-800-normal.woff')
MED = font('manrope', 'manrope-latin-700-normal.woff')
F = lambda path, size: ImageFont.truetype(path, size)

def slug(s):
    s = unicodedata.normalize('NFKD', s.lower())
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s))

LOGO = Image.open(PUB / 'images/logo-full.png').convert('RGBA')

def claws(h):
    p = ROOT / 'tools/claws.png'  # the site's claw strokes (src/components/claw-paths.ts) as a PNG, 1280px tall
    im = Image.open(p).convert('RGBA')
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)

def spaced(d, xy, text, f, fill, track):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + track
    return x

def base():
    W, H = 1200, 630
    im = Image.new('RGBA', (W, H), CREAM)
    c = claws(H)
    im.alpha_composite(c, (W - c.width, 0))
    return im

def fit(d, text, path, maxw, start, lo=40):
    s = start
    while s > lo and d.textlength(text, font=F(path, s)) > maxw:
        s -= 2
    return F(path, s)

def club_card():
    im = base(); d = ImageDraw.Draw(im)
    lg = LOGO.resize((round(LOGO.width * 300 / LOGO.height), 300), Image.LANCZOS)
    im.alpha_composite(lg, (70, 70))
    x = 70 + lg.width + 40
    spaced(d, (x, 120), 'GJ LIONS CRICKET CLUB', F(BOLD, 24), RED_DARK, 4)
    for i, line in enumerate(['ONE CLUB.', 'ONE PRIDE.', 'ONE GAME.']):
        d.text((x - 3, 150 + i * 72), line, font=F(DISPLAY, 84), fill=DEEP)
    d.rectangle((0, 470, 1200, 630), fill=NAVY); d.rectangle((0, 470, 1200, 476), fill=RED)
    d.text((70, 515), 'Squad, results, stats & MVP', font=F(BOLD, 34), fill=CREAM)
    d.text((70, 565), 'gjlionscc.com', font=F(MED, 26), fill=MUTED)
    return im

def player_card(name, role, s, potm):
    im = base(); d = ImageDraw.Draw(im)
    lg = LOGO.resize((round(LOGO.width * 120 / LOGO.height), 120), Image.LANCZOS)
    im.alpha_composite(lg, (60, 50))
    spaced(d, (60 + lg.width + 24, 78), '2026 SEASON', F(BOLD, 22), RED_DARK, 4)
    d.text((60 + lg.width + 24, 108), 'GJ Lions Cricket Club', font=F(BOLD, 28), fill=DEEP)
    f = fit(d, name.upper(), DISPLAY, 760, 120)
    d.text((56, 190), name.upper(), font=f, fill=DEEP)
    spaced(d, (60, 330), role.upper(), F(BOLD, 24), RED_DARK, 4)
    d.rectangle((0, 400, 1200, 630), fill=NAVY); d.rectangle((0, 400, 1200, 406), fill=RED)
    b, w = s['batting'], s['bowling']
    cells = [('MATCHES', str(s['matches']), False), ('RUNS', str(b['runs']), True), ('WICKETS', str(w['wickets']), True),
             ('STRIKE RATE', f"{b['strikeRate']:.1f}" if b['strikeRate'] else '—', False)]
    cw = (1200 - 120) / 4
    for i, (lab, val, hot) in enumerate(cells):
        x = 60 + i * cw
        spaced(d, (x, 440), lab, F(BOLD, 20), MUTED, 3)
        d.text((x - 2, 462), val, font=F(DISPLAY, 96), fill=RED_SOFT if hot else CREAM)
    if potm:
        import math
        cx, cy, R = 72, 601, 12
        d.polygon([(cx + (R if k % 2 == 0 else R * 0.45) * math.sin(k * math.pi / 5), cy - (R if k % 2 == 0 else R * 0.45) * math.cos(k * math.pi / 5)) for k in range(10)], fill=GOLD)
        d.text((92, 585), f'{potm}× Player of the Match', font=F(BOLD, 24), fill=GOLD)
    d.text((1140 - d.textlength('gjlionscc.com', font=F(MED, 22)), 588), 'gjlionscc.com', font=F(MED, 22), fill=MUTED)
    return im

def app_icons():
    out = PUB / 'images'
    def icon(size, logo_frac, bg=CREAM):
        im = Image.new('RGBA', (size, size), bg)
        h = round(size * logo_frac)
        lg = LOGO.resize((round(LOGO.width * h / LOGO.height), h), Image.LANCZOS)
        im.alpha_composite(lg, ((size - lg.width) // 2, (size - h) // 2))
        return im.convert('RGB')
    icon(192, 0.86).save(out / 'app-192.png', optimize=True)
    icon(512, 0.86).save(out / 'app-512.png', optimize=True)
    icon(512, 0.70).save(out / 'app-maskable-512.png', optimize=True)  # logo inside the safe circle
    icon(180, 0.86).save(out / 'apple-touch-icon.png', optimize=True)

def potm_counts():
    """Same Player of the Match rule as the site (src/lib/mvp.ts)."""
    pm = json.loads((PUB / 'data/player-matches.json').read_text())['players']
    def pts(x):
        t = 0
        if 'bat' in x:
            r, b = x['bat']['r'], x['bat']['b']
            t += r + x['bat']['4s'] + 2 * x['bat']['6s'] + (20 if r >= 50 else 10 if r >= 30 else 0)
            if b >= 10:
                sr = r / b * 100
                t += 10 if sr >= 175 else 5 if sr >= 150 else -5 if sr < 80 else 0
        if x.get('bowl') and x['bowl']['b'] > 0:
            w, b, r, m = x['bowl']['w'], x['bowl']['b'], x['bowl']['r'], x['bowl']['m']
            t += 25 * w + (25 if w >= 5 else 10 if w >= 3 else 0) + 10 * m
            if b >= 12:
                e = r / b * 6
                t += 10 if e < 6 else 5 if e < 8 else -5 if e >= 12 else 0
        return t + 10 * x.get('ct', 0)
    best = {}
    for pid, lst in pm.items():
        for x in lst:
            p = pts(x); key = (x.get('bat', {}).get('r', 0) + 20 * (x.get('bowl') or {}).get('w', 0))
            cur = best.get(x['m'])
            if not cur or p > cur[0] or (p == cur[0] and key > cur[2]):
                best[x['m']] = (p, pid, key)
    c = {}
    for p, pid, _ in best.values():
        c[pid] = c.get(pid, 0) + 1
    return c

def main():
    og = PUB / 'og'; og.mkdir(exist_ok=True)
    club_card().convert('RGB').save(og / 'gj-lions.png', optimize=True)
    stats = {str(p['id']): p for p in json.loads((PUB / 'data/stats.json').read_text())['players']}
    squad = json.loads((ROOT / 'src/data/squad-fallback.json').read_text())
    pc = potm_counts()
    n = 0
    for p in squad:
        st = stats.get(str(p.get('cricheroes_id')))
        if not st or not p.get('active', True):
            continue
        role = (p.get('role') or 'Player').replace('Allrounder', 'All-rounder')
        player_card(p['name'], role, st['stats']['all'], pc.get(str(p['cricheroes_id']), 0)).convert('RGB').save(og / f"{slug(p['name'])}.png", optimize=True)
        n += 1
    app_icons()
    print(f'og: club + {n} players; app icons')

if __name__ == '__main__':
    main()
