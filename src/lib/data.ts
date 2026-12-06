import { useEffect, useState } from 'react'
import { asset, slugify } from './utils'
import fallbackSquad from '@/data/squad-fallback.json'

// Public connection details: safe to publish. Changes are protected by row-level security + the admin login.
export const SUPABASE_URL = 'https://yvsadjcorfuejmtmxmji.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_l8dcicgX4RV0gCGVYiAaaQ_Qt0-mTXE'
export const PHOTO_BUCKET = 'player-photos'
export const MEDIA_BUCKET = 'site-media'
// Web3Forms access key for the Join form (public by design). Empty = form falls back to email.
export const WEB3FORMS_KEY = ''
export const CLUB_EMAIL = 'gjlionscc@gmail.com'
export const INSTAGRAM_URL = 'https://www.instagram.com/gjlionscc/'
export const INSTAGRAM_HANDLE = '@gjlionscc'
// Behold JSON feed URL for the Gallery's "Latest from Instagram" (https://behold.so, free plan: 6 newest posts).
// Empty = the Gallery shows a "Follow us on Instagram" card instead.
export const INSTAGRAM_FEED_URL = ''


export const publicUrl = (bucket: string, path: string | null | undefined) =>
  path ? `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` : null

/* ---------- types ---------- */
export interface Batting { innings: number; notOuts: number; runs: number; balls: number; highest: number; highestNotOut: boolean; fours: number; sixes: number; thirties: number; fifties: number; ducks: number; average: number | null; strikeRate: number | null }
export interface Bowling { balls: number; overs: string; runs: number; wickets: number; maidens: number; threeWickets: number; best: string | null; economy: number | null; average: number | null }
export interface Fielding { catches: number; stumpings: number; runOuts: number }
export interface StatLine { matches: number; batting: Batting; bowling: Bowling; fielding: Fielding }
export interface StatPlayer { id: number; name: string; cricheroesUrl: string; stats: { all: StatLine } }
export interface TeamRecord { matches: number; won: number; lost: number; noResult: number; tossWon: number; batFirst: number; fieldFirst: number; winPct: number }
export interface StatsFile { updated: string; teams: { all: { record: TeamRecord } }; players: StatPlayer[] }
export interface Score { runs: number; wickets: number; overs: string }
export interface Match { id: number; date: string; opponent: string; tournament: string; stage: string | null; ground: string | null; city: string | null; overs: number | null; status: 'won' | 'lost' | 'no-result'; result: string; score: Score[]; opponentScore: Score[]; scorecardUrl: string }

export interface PlayerRow {
  id: string; cricheroes_id: number | null; name: string; role: string | null; batting_style: string | null; bowling_style: string | null
  bio: string | null; shirt_number: number | null; is_captain: boolean; is_vice_captain: boolean; is_keeper: boolean
  photo_path: string | null; sort_order: number; active: boolean
}
export interface Player extends PlayerRow { slug: string; photo: string | null; stats: StatLine | null; cricheroesUrl: string | null }
export interface Sponsor { id: string; name: string | null; logo_path: string; website_url: string | null; sort_order: number; active: boolean }
export interface GalleryItem { id: string; kind: 'photo' | 'video'; photo_path: string | null; youtube_url: string | null; caption: string | null; taken_on: string | null; sort_order: number; active: boolean }
export interface Fixture { id: string; match_date: string; start_time: string | null; opponent: string; tournament: string | null; ground: string | null; city: string | null; overs: number | null; notes: string | null; active: boolean }

/* ---------- loading with a tiny cache ---------- */
const cache = new Map<string, Promise<unknown>>()
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) cache.set(key, load().catch((e) => { cache.delete(key); throw e }))
  return cache.get(key) as Promise<T>
}
export const clearCache = (key?: string) => (key ? cache.delete(key) : cache.clear())

function useLoad<T>(key: string, load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  useEffect(() => {
    let live = true
    once(key, load).then((d) => live && setData(d)).catch((e) => live && setError(e))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return { data, error, loading: !data && !error }
}

const getJSON = <T,>(p: string) => fetch(asset(p)).then((r) => { if (!r.ok) throw new Error(p); return r.json() as Promise<T> })

export const loadStats = () => once('stats', () => getJSON<StatsFile>('data/stats.json'))
export const loadMatches = () =>
  once('matches', () => getJSON<{ updated: string; items: Match[] }>('data/matches.json').then((m) => m.items))

// Public pages read through Supabase's REST API with plain fetch (keeps the big client library out of
// the public bundle; the admin page loads it separately). If Supabase can't be reached, fall back.
async function fromTable<T>(table: string, order: string, fallback: T[]): Promise<T[]> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*&order=${order}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    })
    if (!r.ok) throw new Error(String(r.status))
    return (await r.json()) as T[]
  } catch {
    return fallback
  }
}

export const loadPlayerRows = (all = false) =>
  once(all ? 'players-all' : 'players', async () => {
    const rows = await fromTable<PlayerRow>('players', 'sort_order', fallbackSquad as PlayerRow[])
    return all ? rows : rows.filter((r) => r.active)
  })

export async function loadPlayers(): Promise<Player[]> {
  const [rows, stats] = await Promise.all([loadPlayerRows(), loadStats()])
  const byId = new Map(stats.players.map((p) => [p.id, p]))
  const seen = new Set<string>()
  return rows.map((r) => {
    let slug = slugify(r.name)
    while (seen.has(slug)) slug += '-2'
    seen.add(slug)
    const s = r.cricheroes_id ? byId.get(r.cricheroes_id) : undefined
    return {
      ...r,
      slug,
      photo: publicUrl(PHOTO_BUCKET, r.photo_path),
      stats: s?.stats.all ?? null,
      cricheroesUrl: r.cricheroes_id ? s?.cricheroesUrl ?? `https://cricheroes.com/player-profile/${r.cricheroes_id}/${slug}/matches` : null,
    }
  })
}

const FALLBACK_SPONSORS: Sponsor[] = [
  { id: 's1', name: 'Pure Alignment Chiropractic', logo_path: 'assets/images/sponsors/s1.png', website_url: 'https://purealignmentchiropractic.ca/', sort_order: 1, active: true },
  { id: 's2', name: 'Sanju Patel Realtor', logo_path: 'assets/images/sponsors/s2.png', website_url: null, sort_order: 2, active: true },
  { id: 's3', name: 'SayHome Canada', logo_path: 'assets/images/sponsors/s3.png', website_url: 'https://sayhomecanada.com/', sort_order: 3, active: true },
  { id: 's4', name: 'Swarabhyaasa', logo_path: 'assets/images/sponsors/s4.png', website_url: null, sort_order: 4, active: true },
]
/** 'assets/images/…' = bundled with the site; anything else lives in the site-media bucket */
export const sponsorLogo = (p: string) =>
  p.startsWith('assets/') ? asset(p.replace('assets/images/', 'images/')) : publicUrl(MEDIA_BUCKET, p)!

export const loadSponsors = (all = false) =>
  once(all ? 'sponsors-all' : 'sponsors', async () => {
    const rows = await fromTable<Sponsor>('sponsors', 'sort_order', FALLBACK_SPONSORS)
    return all ? rows : rows.filter((r) => r.active)
  })
export const loadGallery = (all = false) =>
  once(all ? 'gallery-all' : 'gallery', async () => {
    const rows = await fromTable<GalleryItem>('gallery_items', 'sort_order', [])
    return all ? rows : rows.filter((r) => r.active)
  })
export const loadFixtures = () =>
  once('fixtures', async () => {
    const rows = await fromTable<Fixture>('fixtures', 'match_date', [])
    const today = new Date().toISOString().slice(0, 10)
    return rows.filter((f) => f.active && f.match_date >= today)
  })
export const loadSettings = () =>
  once('settings', async () => {
    const rows = await fromTable<{ key: string; value: string }>('site_settings', 'key', [
      { key: 'notice', value: '' },
      { key: 'notice_on', value: 'false' },
    ])
    return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, string> & { notice?: string; notice_on?: string }
  })

export interface PMBat { pos: number; r: number; b: number; '4s': number; '6s': number; out: string }
export interface PMBowl { b: number; r: number; w: number; m: number }
export interface PlayerMatch { m: number; d: string; opp: string; res: 'W' | 'L'; bat?: PMBat; bowl?: PMBowl; ct?: number }
export const loadPlayerMatches = () =>
  once('pm', () => getJSON<{ updated: string; players: Record<string, PlayerMatch[]> }>('data/player-matches.json').then((j) => j.players))
export const usePlayerMatches = () => useLoad('h-pm', loadPlayerMatches)

export const useStats = () => useLoad('h-stats', loadStats)
export const useMatches = () => useLoad('h-matches', loadMatches)
export const usePlayers = () => useLoad('h-players', loadPlayers)
export const useSponsors = () => useLoad('h-sponsors', () => loadSponsors())
export const useGallery = () => useLoad('h-gallery', () => loadGallery())
export const useFixtures = () => useLoad('h-fixtures', loadFixtures)
export const useSettings = () => useLoad('h-settings', loadSettings)

/* ---------- helpers ---------- */
export const fmtScore = (s?: Score[]) => (s && s[0] ? `${s[0].runs}/${s[0].wickets}` : '—')
export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('en-CA', opts)
export const shortTournament = (t: string) => t.split(' (')[0]
export const youtubeId = (url: string) => {
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)
  return m ? m[1] : null
}
