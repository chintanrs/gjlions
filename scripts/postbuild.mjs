// GitHub Pages serves static files only. Give every page its own index.html so links and
// refreshes return a real page (200), and use 404.html as the catch-all for anything else
// (e.g. players added later through the admin page).
import { copyFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const dist = 'dist'
if (process.env.VITE_HASH) process.exit(0) // preview build: single page, nothing to do
const index = join(dist, 'index.html')
const routes = ['squad', 'matches', 'stats', 'gallery', 'sponsors', 'join', 'compare', 'admin']
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
for (const p of JSON.parse(readFileSync('src/data/squad-fallback.json', 'utf8'))) routes.push(`squad/${slug(p.name)}`)
for (const r of routes) {
  mkdirSync(join(dist, r), { recursive: true })
  copyFileSync(index, join(dist, r, 'index.html'))
}
copyFileSync(index, join(dist, '404.html'))
if (!existsSync(join(dist, 'CNAME'))) throw new Error('CNAME missing from dist')
console.log(`postbuild: ${routes.length} routes + 404.html`)
