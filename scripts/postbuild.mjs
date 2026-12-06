// GitHub Pages serves static files only. Give every page its own index.html so links and
// refreshes return a real page (200), and use 404.html as the catch-all for anything else
// (e.g. players added later through the admin page).
// Each page also gets its own title, description and link-preview image (WhatsApp, iMessage,
// Facebook and Google read these without running the site's JavaScript), plus a sitemap for Google.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const dist = 'dist'
if (process.env.VITE_HASH) process.exit(0) // preview build: single page, nothing to do
const SITE = 'https://gjlionscc.com'
const html = readFileSync(join(dist, 'index.html'), 'utf8')
if (!/<!--meta-->[\s\S]*<!--\/meta-->/.test(html)) throw new Error('meta markers missing from index.html')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const CLUB = 'GJ Lions Cricket Club'

function page({ path, title, description, image = 'gj-lions', noindex = false }) {
  const url = `${SITE}/${path ? path + '/' : ''}`
  const meta = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:image" content="${SITE}/og/${image}.png">`,
    `<meta property="og:image:alt" content="${esc(title)}">`,
    noindex ? '<meta name="robots" content="noindex">' : '',
  ].filter(Boolean).join('\n')
  const out = html.replace(/<!--meta-->[\s\S]*<!--\/meta-->/, meta)
  const dir = path ? join(dist, path) : dist
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), out)
}

const pages = [
  { path: '', title: `${CLUB} · One club. One pride. One game.`, description: 'Squad, results, stats and MVP for GJ Lions Cricket Club. Built on passion. United by cricket.' },
  { path: 'squad', title: `Squad · ${CLUB}`, description: 'Meet the GJ Lions squad: every player, their role and their season stats.' },
  { path: 'matches', title: `Matches & results · ${CLUB}`, description: 'Every GJ Lions result with scorecards and Player of the Match. New season starts in spring 2027.' },
  { path: 'stats', title: `Stats & MVP · ${CLUB}`, description: 'Season MVP, run and wicket leaderboards and every player’s numbers for GJ Lions Cricket Club.' },
  { path: 'gallery', title: `Gallery · ${CLUB}`, description: 'Match photos, videos and the latest from @gjlionscc on Instagram.' },
  { path: 'sponsors', title: `Sponsors · ${CLUB}`, description: 'The businesses powering GJ Lions Cricket Club, and how to become a sponsor.' },
  { path: 'join', title: `Join the club · ${CLUB}`, description: 'Want to play for GJ Lions Cricket Club? Send us your details and we’ll be in touch.' },
  { path: 'compare', title: `Compare players · ${CLUB}`, description: 'Put two GJ Lions players side by side: runs, wickets, strike rate, economy and more.' },
  { path: 'admin', title: `Admin · ${CLUB}`, description: 'GJ Lions admin portal.', noindex: true },
]

const stats = JSON.parse(readFileSync('public/data/stats.json', 'utf8'))
const byId = new Map(stats.players.map((p) => [p.id, p]))
const season = stats.updated.slice(0, 4)
for (const p of JSON.parse(readFileSync('src/data/squad-fallback.json', 'utf8'))) {
  if (p.active === false) continue
  const s = byId.get(p.cricheroes_id)?.stats.all
  const role = (p.role || 'Player').replace(/^Allrounder$/i, 'All-rounder')
  const bits = s ? [`${s.batting.runs} runs`, s.bowling.wickets ? `${s.bowling.wickets} wickets` : null].filter(Boolean).join(', ') : null
  const ps = slug(p.name)
  pages.push({
    path: `squad/${ps}`,
    title: `${p.name} · ${CLUB}`,
    description: s ? `${role} for GJ Lions. ${season} season: ${bits} in ${s.matches} matches.` : `${role} for GJ Lions Cricket Club.`,
    image: existsSync(join(dist, 'og', `${ps}.png`)) ? ps : 'gj-lions',
  })
}

for (const p of pages) page(p)
// anything unknown: the app shows its own "not found" page
writeFileSync(join(dist, '404.html'), html.replace(/<!--meta-->[\s\S]*<!--\/meta-->/, `<title>Page not found · ${CLUB}</title>\n<meta name="robots" content="noindex">`))

const today = new Date().toISOString().slice(0, 10)
const urls = pages.filter((p) => !p.noindex).map((p) => {
  const pri = p.path === '' ? '1.0' : p.path.startsWith('squad/') ? '0.6' : '0.8'
  return `  <url><loc>${SITE}/${p.path ? p.path + '/' : ''}</loc><lastmod>${today}</lastmod><priority>${pri}</priority></url>`
})
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)

if (!existsSync(join(dist, 'CNAME'))) throw new Error('CNAME missing from dist')
console.log(`postbuild: ${pages.length} pages with their own previews, 404.html, sitemap.xml (${urls.length} urls)`)
