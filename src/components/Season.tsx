import { useSearchParams } from 'react-router-dom'
import { Pill } from './ui'

/** Season from ?season= (defaults to the newest season). */
export function useSeason(seasons: string[]) {
  const [params, setParams] = useSearchParams()
  const want = params.get('season')
  const season = want === 'all' || (want && seasons.includes(want)) ? want : seasons[0] ?? 'all'
  const set = (s: string) => {
    const next = new URLSearchParams(params)
    if (s === seasons[0]) next.delete('season')
    else next.set('season', s)
    setParams(next, { replace: true })
  }
  return [season, set] as const
}

export const seasonLabel = (s: string) => (s === 'all' ? 'All seasons' : `${s} season`)

/** Season switcher: appears once the club has more than one season of games. */
export function SeasonSwitch({ seasons, value, onChange }: { seasons: string[]; value: string; onChange: (s: string) => void }) {
  if (seasons.length < 2) return null
  return (
    <div role="group" aria-label="Season" className="flex flex-wrap gap-2">
      {seasons.map((s) => (
        <Pill key={s} active={value === s} onClick={() => onChange(s)}>{s}</Pill>
      ))}
      <Pill active={value === 'all'} onClick={() => onChange('all')}>All time</Pill>
    </div>
  )
}
