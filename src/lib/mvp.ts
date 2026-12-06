import type { Match, PlayerMatch, StatLine } from './data'
import { oversText } from './form'

/**
 * MVP points for one player in one match, worked out from their batting, bowling and catches.
 *  Batting: 1 per run, +1 per four, +2 per six, +10 for 30+, +20 for 50+,
 *           strike-rate bonus with 10+ balls (+10 at 175+, +5 at 150+, −5 under 80).
 *  Bowling: 25 per wicket, +10 for 3+ wickets, +25 for 5+, +10 per maiden,
 *           economy bonus with 2+ overs (+10 under 6, +5 under 8, −5 at 12+).
 *  Fielding: 10 per catch or stumping.
 */
export function points(x: PlayerMatch) {
  let bat = 0, bowl = 0
  if (x.bat) {
    const { r, b } = x.bat
    bat = r + x.bat['4s'] + 2 * x.bat['6s'] + (r >= 50 ? 20 : r >= 30 ? 10 : 0)
    if (b >= 10) {
      const sr = (r / b) * 100
      bat += sr >= 175 ? 10 : sr >= 150 ? 5 : sr < 80 ? -5 : 0
    }
  }
  if (x.bowl && x.bowl.b > 0) {
    const { w, b, r, m } = x.bowl
    bowl = 25 * w + (w >= 5 ? 25 : w >= 3 ? 10 : 0) + 10 * m
    if (b >= 12) {
      const eco = (r / b) * 6
      bowl += eco < 6 ? 10 : eco < 8 ? 5 : eco >= 12 ? -5 : 0
    }
  }
  const field = 10 * (x.ct ?? 0)
  return { bat, bowl, field, total: bat + bowl + field }
}

/** "30* (15) · 2/17 · 1 ct" */
export function lineText(x: PlayerMatch) {
  const parts: string[] = []
  if (x.bat) parts.push(`${x.bat.r}${x.bat.out === 'NO' ? '*' : ''} (${x.bat.b})`)
  if (x.bowl && x.bowl.b > 0) parts.push(`${x.bowl.w}/${x.bowl.r} (${oversText(x.bowl.b)})`)
  if (x.ct) parts.push(`${x.ct} ct`)
  return parts.join(' · ')
}

export const seasonOf = (date: string) => date.slice(0, 4)

/** Newest first */
export const seasonsIn = (dates: string[]) => [...new Set(dates.map(seasonOf))].sort().reverse()

export interface Potm { pid: string; pts: number; line: PlayerMatch }

/** Player of the Match for every completed match: the Lion with the most MVP points. */
export function playersOfTheMatch(all: Record<string, PlayerMatch[]>) {
  const best = new Map<number, Potm>()
  for (const [pid, list] of Object.entries(all)) {
    for (const x of list) {
      const pts = points(x).total
      const cur = best.get(x.m)
      const runs = (y: PlayerMatch) => (y.bat?.r ?? 0) + 20 * (y.bowl?.w ?? 0)
      if (!cur || pts > cur.pts || (pts === cur.pts && runs(x) > runs(cur.line))) best.set(x.m, { pid, pts, line: x })
    }
  }
  return best
}

export interface MvpRow { pid: string; pts: number; bat: number; bowl: number; field: number; matches: number; potm: number }

/** Season MVP table (season = 'all' for every season). */
export function mvpTable(all: Record<string, PlayerMatch[]>, season: string) {
  const potm = playersOfTheMatch(all)
  const potmCount = new Map<string, number>()
  for (const p of potm.values()) if (season === 'all' || seasonOf(p.line.d) === season) potmCount.set(p.pid, (potmCount.get(p.pid) ?? 0) + 1)
  const rows: MvpRow[] = []
  for (const [pid, list] of Object.entries(all)) {
    const r: MvpRow = { pid, pts: 0, bat: 0, bowl: 0, field: 0, matches: 0, potm: potmCount.get(pid) ?? 0 }
    for (const x of list) {
      if (season !== 'all' && seasonOf(x.d) !== season) continue
      const p = points(x)
      r.pts += p.total; r.bat += p.bat; r.bowl += p.bowl; r.field += p.field; r.matches++
    }
    if (r.matches) rows.push(r)
  }
  return rows.sort((a, b) => b.pts - a.pts || b.potm - a.potm)
}

/** A season's figures for one player, rebuilt from their match lines (used when there's more than one season). */
export function statLineFrom(list: PlayerMatch[]): StatLine {
  const inn = list.filter((x) => x.bat)
  const outs = inn.filter((x) => x.bat!.out !== 'NO' && x.bat!.out !== 'RT').length
  const runs = inn.reduce((s, x) => s + x.bat!.r, 0)
  const balls = inn.reduce((s, x) => s + x.bat!.b, 0)
  const top = [...inn].sort((a, b) => b.bat!.r - a.bat!.r || (a.bat!.out === 'NO' ? -1 : 1))[0]
  const bw = list.filter((x) => x.bowl && x.bowl.b > 0)
  const bb = bw.reduce((s, x) => s + x.bowl!.b, 0)
  const br = bw.reduce((s, x) => s + x.bowl!.r, 0)
  const wk = bw.reduce((s, x) => s + x.bowl!.w, 0)
  const best = [...bw].sort((a, b) => b.bowl!.w - a.bowl!.w || a.bowl!.r - b.bowl!.r)[0]
  const r2 = (n: number) => Math.round(n * 100) / 100
  return {
    matches: list.length,
    batting: {
      innings: inn.length, notOuts: inn.length - outs, runs, balls,
      highest: top?.bat!.r ?? 0, highestNotOut: top?.bat!.out === 'NO',
      fours: inn.reduce((s, x) => s + x.bat!['4s'], 0), sixes: inn.reduce((s, x) => s + x.bat!['6s'], 0),
      thirties: inn.filter((x) => x.bat!.r >= 30 && x.bat!.r < 50).length, fifties: inn.filter((x) => x.bat!.r >= 50).length,
      ducks: inn.filter((x) => x.bat!.r === 0 && x.bat!.out !== 'NO').length,
      average: outs ? r2(runs / outs) : null, strikeRate: balls ? r2((runs / balls) * 100) : null,
    },
    bowling: {
      balls: bb, overs: oversText(bb), runs: br, wickets: wk, maidens: bw.reduce((s, x) => s + x.bowl!.m, 0),
      threeWickets: bw.filter((x) => x.bowl!.w >= 3).length, best: best && best.bowl!.w ? `${best.bowl!.w}/${best.bowl!.r}` : null,
      economy: bb ? r2((br / bb) * 6) : null, average: wk ? r2(br / wk) : null,
    },
    fielding: { catches: list.reduce((s, x) => s + (x.ct ?? 0), 0), stumpings: 0, runOuts: 0 },
  }
}

export const matchSeason = (m: Match) => seasonOf(m.date)
