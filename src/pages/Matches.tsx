import { useMemo, useState } from 'react'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { PageHero, Top } from '@/components/Layout'
import { Container, ExternalIcon, Loading, Pill, Reveal, SectionTitle } from '@/components/ui'
import { fmtDate, fmtScore, shortTournament, useFixtures, useMatches, useStats, type Match } from '@/lib/data'
import { cn } from '@/lib/utils'

const STATUS = {
  won: { label: 'Won', cls: 'bg-red text-white' },
  lost: { label: 'Lost', cls: 'bg-line text-cream' },
  'no-result': { label: 'No result', cls: 'bg-gold text-navy-deep' },
} as const

export function ResultCard({ m, compact = false }: { m: Match; compact?: boolean }) {
  const st = STATUS[m.status]
  const usWin = m.status === 'won'
  const themWin = m.status === 'lost'
  const superOver = m.score.length > 1
  const line = (name: string, s: Match['score'], win: boolean) => (
    <div className={cn('flex justify-between gap-3', win ? 'font-extrabold text-cream' : 'font-medium text-mist')}>
      <span className="min-w-0 truncate">{name}</span>
      <span className="shrink-0 tabular-nums">
        {fmtScore(s)} {s[0] && <span className="font-medium text-muted">({s[0].overs})</span>}
      </span>
    </div>
  )
  return (
    <article className={cn('flex flex-col gap-3 rounded-2xl bg-navy p-4 sm:p-5', !compact && 'lg:flex-row lg:items-center lg:gap-6')}>
      <div className={cn('flex items-start justify-between gap-3', !compact && 'lg:contents')}>
        <span className={cn('eyebrow shrink-0 rounded-md px-2.5 py-1.5 text-[11px] tracking-wider', st.cls)}>{st.label}</span>
        <div className={cn('min-w-0 flex-1 text-right', !compact && 'lg:text-left')}>
          <p className="truncate font-extrabold lg:text-[17px]">vs {m.opponent}</p>
          <p className="mt-0.5 text-[13px] text-muted">
            {fmtDate(m.date)} · {shortTournament(m.tournament)}
            {!compact && m.stage ? ` · ${m.stage}` : ''}
            {superOver ? ' · Super over' : ''}
          </p>
        </div>
      </div>
      <div className={cn('text-[15px] leading-7', compact ? '' : 'lg:w-[300px]')}>
        {line('GJ Lions', m.score, usWin)}
        {line(m.opponent, m.opponentScore, themWin)}
      </div>
      {!compact && (
        <a href={m.scorecardUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1 self-start text-sm font-extrabold text-red-soft hover:text-cream lg:self-center">
          Scorecard <ExternalIcon />
        </a>
      )}
    </article>
  )
}

export default function Matches() {
  const { data: matches } = useMatches()
  const { data: stats } = useStats()
  const { data: fixtures } = useFixtures()
  const [filter, setFilter] = useState<'all' | Match['status']>('all')
  const [showAll, setShowAll] = useState(false)
  const rec = stats?.teams.all.record

  const list = useMemo(() => (matches ?? []).filter((m) => filter === 'all' || m.status === filter), [matches, filter])
  const shown = showAll ? list : list.slice(0, 12)
  const groups = useMemo(() => {
    const g: [string, Match[]][] = []
    for (const m of shown) {
      const k = fmtDate(m.date, { month: 'long', year: 'numeric' })
      const last = g[g.length - 1]
      if (last && last[0] === k) last[1].push(m)
      else g.push([k, [m]])
    }
    return g
  }, [shown])

  return (
    <>
      <Top>
        <PageHero eyebrow="Fixtures & results" lines={['Every', 'game.']} />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          {fixtures && fixtures.length > 0 ? (
            <section>
              <SectionTitle>Coming up</SectionTitle>
              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {fixtures.map((f) => (
                  <article key={f.id} className="rounded-2xl border-[1.5px] border-gold p-5">
                    <p className="eyebrow text-gold">{fmtDate(f.match_date, { weekday: 'long', day: 'numeric', month: 'long' })}{f.start_time ? ` · ${f.start_time}` : ''}</p>
                    <p className="display mt-2 text-[34px]">GJ Lions vs {f.opponent}</p>
                    <p className="mt-1 text-sm text-mist">{[f.tournament, f.ground, f.city, f.overs ? `${f.overs} overs` : null].filter(Boolean).join(' · ')}</p>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <Reveal>
              <section className="flex flex-col gap-2 rounded-[20px] border-[1.5px] border-gold p-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 sm:p-8">
                <p className="eyebrow text-gold">No fixtures yet</p>
                <p className="display flex-1 text-[34px] sm:text-[40px]">Season 2 starts June 2027</p>
                <p className="text-mist">Games show here as soon as they're announced.</p>
              </section>
            </Reveal>
          )}

          <section className="mt-16">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <SectionTitle>2026 results</SectionTitle>
                {rec && (
                  <p className="mt-3 text-lg font-bold text-mist sm:text-xl">
                    <NumberTicker value={rec.matches} /> played · <span className="text-red-soft"><NumberTicker value={rec.won} /> won</span> · <NumberTicker value={rec.lost} /> lost · <NumberTicker value={rec.noResult} /> no result
                  </p>
                )}
              </div>
              <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
                {(
                  [
                    ['all', 'All'],
                    ['won', 'Won'],
                    ['lost', 'Lost'],
                  ] as const
                ).map(([k, l]) => (
                  <Pill key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Pill>
                ))}
              </div>
            </div>
            {!matches ? (
              <Loading />
            ) : (
              groups.map(([month, ms]) => (
                <div key={month}>
                  <h3 className="eyebrow mb-3 mt-8 text-muted">{month}</h3>
                  <div className="flex flex-col gap-2.5">
                    {ms.map((m) => (
                      <ResultCard key={m.id} m={m} />
                    ))}
                  </div>
                </div>
              ))
            )}
            {list.length > shown.length && (
              <button type="button" onClick={() => setShowAll(true)} className="mt-6 min-h-12 rounded-full border-[1.5px] border-line-2 px-6 font-extrabold hover:border-cream">
                Show all {list.length} matches
              </button>
            )}
          </section>
        </Container>
      </main>
    </>
  )
}
