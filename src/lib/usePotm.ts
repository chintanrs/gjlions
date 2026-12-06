import { useMemo } from 'react'
import { usePlayerMatches, usePlayers, useStats } from './data'
import { lineText, playersOfTheMatch } from './mvp'

export interface PotmInfo { name: string; slug: string | null; text: string }

/** Names and links for every player in the match data (current squad players get a profile link). */
export function usePeople() {
  const { data: stats } = useStats()
  const { data: players } = usePlayers()
  return useMemo(() => {
    const m = new Map<string, { name: string; slug: string | null; photo: string | null }>()
    for (const p of stats?.players ?? []) m.set(String(p.id), { name: p.name, slug: null, photo: null })
    for (const p of players ?? []) if (p.cricheroes_id) m.set(String(p.cricheroes_id), { name: p.name, slug: p.slug, photo: p.photo })
    return m
  }, [stats, players])
}

/** Player of the Match for every completed match, keyed by match id. */
export function usePotm() {
  const { data: pm } = usePlayerMatches()
  const people = usePeople()
  return useMemo(() => {
    const out = new Map<number, PotmInfo>()
    if (!pm) return out
    for (const [mid, p] of playersOfTheMatch(pm)) {
      const who = people.get(p.pid)
      if (who) out.set(mid, { name: who.name, slug: who.slug, text: lineText(p.line) })
    }
    return out
  }, [pm, people])
}
