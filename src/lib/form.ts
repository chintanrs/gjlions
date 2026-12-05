import type { Match, PlayerMatch } from './data'

/** Figures for one player's season, worked out from their match-by-match lines. */

export const OUT_LABEL: Record<string, string> = {
  C: 'Caught', B: 'Bowled', LBW: 'LBW', RO: 'Run out', ST: 'Stumped', HW: 'Hit wicket', RT: 'Retired', O: 'Other',
}

export const shortDate = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-CA', { day: 'numeric', month: 'short' })
export const oversText = (balls: number) => `${Math.floor(balls / 6)}${balls % 6 ? '.' + (balls % 6) : ''}`
const titleCase = (s: string) =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\b(Cc|Ssc|Cvr|Gta|Cct)\b/gi, (x) => x.toUpperCase()) : s

/** Oldest first */
export const chronological = (pm: PlayerMatch[]) => [...pm].sort((a, b) => a.d.localeCompare(b.d) || a.m - b.m)

export const innings = (pm: PlayerMatch[]) => pm.filter((x) => x.bat)
export const lastInnings = (pm: PlayerMatch[], n = 5) => chronological(innings(pm)).slice(-n)

export function bestInnings(pm: PlayerMatch[], n = 3) {
  return innings(pm)
    .sort((a, b) => b.bat!.r - a.bat!.r || a.bat!.b - b.bat!.b)
    .slice(0, n)
    .filter((x) => x.bat!.r > 0)
}

export function bestBowling(pm: PlayerMatch[], n = 3) {
  return pm
    .filter((x) => x.bowl && x.bowl.w > 0)
    .sort((a, b) => b.bowl!.w - a.bowl!.w || a.bowl!.r - b.bowl!.r)
    .slice(0, n)
}

export function dismissals(pm: PlayerMatch[]) {
  const c: Record<string, number> = {}
  let notOut = 0
  for (const x of innings(pm)) {
    if (x.bat!.out === 'NO') notOut++
    else c[x.bat!.out] = (c[x.bat!.out] ?? 0) + 1
  }
  const rows = Object.entries(c)
    .map(([k, v]) => ({ key: k, label: OUT_LABEL[k] ?? k, value: v }))
    .sort((a, b) => b.value - a.value)
  return { rows, notOut, total: rows.reduce((a, r) => a + r.value, 0) }
}

export function runsByOpponent(pm: PlayerMatch[], n = 6) {
  const m = new Map<string, { name: string; runs: number; inns: number }>()
  for (const x of innings(pm)) {
    const k = x.opp.trim().toUpperCase()
    const e = m.get(k) ?? { name: titleCase(x.opp.trim()), runs: 0, inns: 0 }
    e.runs += x.bat!.r
    e.inns++
    m.set(k, e)
  }
  return [...m.values()].sort((a, b) => b.runs - a.runs || a.inns - b.inns).slice(0, n).filter((e) => e.runs > 0)
}

export interface Milestone { id: string; label: string; done: boolean; when?: PlayerMatch; progress?: [number, number] }

/** Milestones in the order a player reaches them; each earned one carries the match it came in. */
export function milestones(pm: PlayerMatch[], catches: number): Milestone[] {
  const ch = chronological(pm)
  const out: Milestone[] = []
  const firstWhere = (f: (x: PlayerMatch) => boolean) => ch.find(f)
  const cumulative = (get: (x: PlayerMatch) => number, target: number) => {
    let t = 0
    for (const x of ch) {
      t += get(x)
      if (t >= target) return x
    }
    return undefined
  }
  const runs = ch.reduce((a, x) => a + (x.bat?.r ?? 0), 0)
  const wkts = ch.reduce((a, x) => a + (x.bowl?.w ?? 0), 0)

  const single: [string, string, (x: PlayerMatch) => boolean][] = [
    ['30', 'First 30', (x) => (x.bat?.r ?? 0) >= 30],
    ['50', 'First fifty', (x) => (x.bat?.r ?? 0) >= 50],
    ['100', 'First hundred', (x) => (x.bat?.r ?? 0) >= 100],
    ['3w', 'First 3-wicket haul', (x) => (x.bowl?.w ?? 0) >= 3],
    ['5w', 'First 5-wicket haul', (x) => (x.bowl?.w ?? 0) >= 5],
  ]
  for (const [id, label, f] of single) {
    const when = firstWhere(f)
    if (when) out.push({ id, label, done: true, when })
  }
  for (const t of [100, 250, 500, 1000, 2000]) {
    const when = cumulative((x) => x.bat?.r ?? 0, t)
    out.push({ id: `r${t}`, label: `${t.toLocaleString()} runs`, done: !!when, when, progress: when ? undefined : [runs, t] })
  }
  for (const t of [10, 25, 50, 100]) {
    const when = cumulative((x) => x.bowl?.w ?? 0, t)
    out.push({ id: `w${t}`, label: `${t} wickets`, done: !!when, when, progress: when ? undefined : [wkts, t] })
  }
  for (const t of [10, 25, 50]) out.push({ id: `c${t}`, label: `${t} catches`, done: catches >= t, progress: catches >= t ? undefined : [catches, t] })

  const earned = out.filter((m) => m.done)
  // only the next unearned target in each family, so the list stays short
  const next = ['r', 'w', 'c']
    .map((f) => out.find((m) => !m.done && m.id.startsWith(f)))
    .filter((m): m is Milestone => !!m && (m.progress?.[0] ?? 0) > 0)
  return [...earned, ...next]
}

/** Player's runs as a share of every run the team scored in completed matches (super overs excluded). */
export function shareOfTeamRuns(pm: PlayerMatch[], matches: Match[]) {
  const teamRuns = matches.filter((m) => m.status !== 'no-result').reduce((a, m) => a + (m.score[0]?.runs ?? 0), 0)
  const runs = innings(pm).reduce((a, x) => a + x.bat!.r, 0)
  return teamRuns ? { runs, teamRuns, pct: (runs / teamRuns) * 100 } : null
}

export function teamWicketsShare(pm: PlayerMatch[], matches: Match[]) {
  const teamW = matches.filter((m) => m.status !== 'no-result').reduce((a, m) => a + (m.opponentScore[0]?.wickets ?? 0), 0)
  const w = pm.reduce((a, x) => a + (x.bowl?.w ?? 0), 0)
  return teamW ? { w, teamW, pct: (w / teamW) * 100 } : null
}
