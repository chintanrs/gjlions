import { useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { HyperText } from '@/components/magicui/hyper-text'
import { PageHero, Top } from '@/components/Layout'
import { Avatar, Container, Loading, Reveal } from '@/components/ui'
import { usePlayers, type Player, type StatLine } from '@/lib/data'
import { cn } from '@/lib/utils'
import { roleLabel } from './Squad'

type Row = { label: string; get: (s: StatLine) => number | null; show?: (s: StatLine) => string; lower?: boolean; decimals?: number }
const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: 'Batting',
    rows: [
      { label: 'Matches', get: (s) => s.matches },
      { label: 'Runs', get: (s) => s.batting.runs },
      { label: 'Highest score', get: (s) => s.batting.highest, show: (s) => `${s.batting.highest}${s.batting.highestNotOut ? '*' : ''}` },
      { label: 'Average', get: (s) => s.batting.average, decimals: 2 },
      { label: 'Strike rate', get: (s) => s.batting.strikeRate, decimals: 2 },
      { label: 'Fours', get: (s) => s.batting.fours },
      { label: 'Sixes', get: (s) => s.batting.sixes },
      { label: '30s / 50s', get: (s) => s.batting.thirties + s.batting.fifties * 2, show: (s) => `${s.batting.thirties} / ${s.batting.fifties}` },
    ],
  },
  {
    title: 'Bowling',
    rows: [
      { label: 'Wickets', get: (s) => s.bowling.wickets },
      { label: 'Overs', get: (s) => s.bowling.balls, show: (s) => s.bowling.overs },
      { label: 'Economy', get: (s) => (s.bowling.balls ? s.bowling.economy : null), lower: true, decimals: 2 },
      { label: 'Average', get: (s) => (s.bowling.wickets ? s.bowling.average : null), lower: true, decimals: 2 },
      { label: 'Best', get: (s) => (s.bowling.wickets ? s.bowling.wickets * 1000 - (Number(s.bowling.best?.split('/')[1]) || 0) : null), show: (s) => s.bowling.best ?? '—' },
      { label: '3-wicket hauls', get: (s) => s.bowling.threeWickets },
    ],
  },
  {
    title: 'Fielding',
    rows: [
      { label: 'Catches', get: (s) => s.fielding.catches },
      { label: 'Stumpings', get: (s) => s.fielding.stumpings },
      { label: 'Run outs', get: (s) => s.fielding.runOuts },
    ],
  },
]

const fmt = (r: Row, s: StatLine | null) => {
  if (!s) return '—'
  if (r.show) return r.show(s)
  const v = r.get(s)
  return v == null ? '—' : r.decimals ? v.toFixed(r.decimals) : String(v)
}
/** -1 = left better, 1 = right better, 0 = level / not comparable */
const winner = (r: Row, a: StatLine | null, b: StatLine | null) => {
  const x = a ? r.get(a) : null, y = b ? r.get(b) : null
  if (x == null || y == null || x === y) return 0
  return (r.lower ? x < y : x > y) ? -1 : 1
}

function Picker({ value, players, onChange, label, other }: { value: string; players: Player[]; onChange: (s: string) => void; label: string; other: string }) {
  return (
    <label className="flex flex-col gap-2 text-[13px] font-bold text-mist">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-[10px] border-[1.5px] border-line bg-navy-deep px-3.5 py-3 text-[16px] text-cream focus:border-cream focus:outline-none">
        {players.map((p) => (
          <option key={p.slug} value={p.slug} disabled={p.slug === other}>{p.name}</option>
        ))}
      </select>
    </label>
  )
}

function Side({ p, align }: { p: Player; align: 'left' | 'right' }) {
  return (
    <Link to={`/squad/${p.slug}`} className={cn('flex min-w-0 flex-col items-center gap-3 no-underline sm:flex-row', align === 'right' && 'sm:flex-row-reverse sm:text-right')}>
      <Avatar name={p.name} photo={p.photo} className="h-20 w-20 shrink-0 rounded-full sm:h-24 sm:w-24" textClass="text-[34px] sm:text-[40px]" />
      <span className="min-w-0 text-center">
        <HyperText key={p.slug} className="whitespace-normal display text-[30px] leading-none sm:text-[40px]">{p.name}</HyperText>
        <span className="eyebrow mt-1.5 block text-[11px] text-red-soft">{roleLabel(p.role)}</span>
      </span>
    </Link>
  )
}

export default function Compare() {
  const { data } = usePlayers()
  const [params, setParams] = useSearchParams()
  const players = useMemo(() => (data ?? []).filter((p) => p.stats).sort((a, b) => a.name.localeCompare(b.name)), [data])
  const byRuns = useMemo(() => [...players].sort((a, b) => b.stats!.batting.runs - a.stats!.batting.runs), [players])

  const aSlug = params.get('a') && players.some((p) => p.slug === params.get('a')) ? params.get('a')! : byRuns[0]?.slug
  const bSlugRaw = params.get('b') && players.some((p) => p.slug === params.get('b')) ? params.get('b')! : byRuns.find((p) => p.slug !== aSlug)?.slug
  const bSlug = bSlugRaw === aSlug ? byRuns.find((p) => p.slug !== aSlug)?.slug : bSlugRaw
  const A = players.find((p) => p.slug === aSlug)
  const B = players.find((p) => p.slug === bSlug)

  useEffect(() => {
    document.title = A && B ? `${A.name} vs ${B.name} · GJ Lions` : 'Compare players · GJ Lions'
  }, [A, B])

  const set = (k: 'a' | 'b', v: string) => {
    const n = new URLSearchParams(params)
    n.set('a', k === 'a' ? v : aSlug ?? '')
    n.set('b', k === 'b' ? v : bSlug ?? '')
    setParams(n, { replace: true })
  }

  let lead = 0, trail = 0
  if (A && B) for (const g of GROUPS) for (const r of g.rows) { const w = winner(r, A.stats, B.stats); if (w === -1) lead++; else if (w === 1) trail++ }

  return (
    <>
      <Top>
        <PageHero eyebrow="Head to head" lines={['Compare', 'players.']} />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          {!data ? (
            <Loading />
          ) : !A || !B ? (
            <p className="text-mist">Not enough players with stats to compare yet.</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Picker label="Player 1" value={A.slug} other={B.slug} players={players} onChange={(v) => set('a', v)} />
                <Picker label="Player 2" value={B.slug} other={A.slug} players={players} onChange={(v) => set('b', v)} />
              </div>

              <Reveal>
                <section className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-[20px] bg-navy p-5 sm:gap-6 sm:p-8">
                  <Side p={A} align="left" />
                  <span className="display rounded-full bg-red px-3 py-2 text-[22px] text-white sm:text-[28px]">VS</span>
                  <Side p={B} align="right" />
                </section>
              </Reveal>

              <p className="mt-6 text-center text-[17px] text-mist">
                {lead === trail ? (
                  <>Dead level: <b className="text-cream">{lead}–{trail}</b> on the numbers below.</>
                ) : (
                  <>
                    <b className="text-cream">{(lead > trail ? A : B).name.split(' ')[0]}</b> leads on <b className="text-cream">{Math.max(lead, trail)}</b> of the {lead + trail} categories that aren't tied.
                  </>
                )}
              </p>

              <div className="mt-8 flex flex-col gap-4">
                {GROUPS.map((g) => (
                  <Reveal key={g.title}>
                    <section className="rounded-[20px] bg-navy p-4 sm:p-7">
                      <h2 className="display text-[30px]">{g.title}</h2>
                      <ul className="mt-3">
                        {g.rows.map((r) => {
                          const w = winner(r, A.stats, B.stats)
                          const x = r.get(A.stats!), y = r.get(B.stats!)
                          const both = x != null && y != null && x + y > 0 && !r.lower && r.label !== 'Best'
                          return (
                            <li key={r.label} className="border-b border-navy-2 py-3 last:border-0">
                              <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3">
                                <span className={cn('display text-[28px] tabular-nums sm:text-[34px]', w === -1 ? 'text-red-soft' : 'text-cream/80')}>{fmt(r, A.stats)}</span>
                                <span className="text-center text-[13px] font-bold text-muted">{r.label}{r.lower ? ' (lower is better)' : ''}</span>
                                <span className={cn('display text-right text-[28px] tabular-nums sm:text-[34px]', w === 1 ? 'text-red-soft' : 'text-cream/80')}>{fmt(r, B.stats)}</span>
                              </div>
                              {both && (
                                <div className="mt-2 flex h-1.5 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
                                  <span className="rounded-l-full bg-red-soft" style={{ width: `${(x! / (x! + y!)) * 100}%`, opacity: w === -1 ? 1 : 0.45 }} />
                                  <span className="flex-1 rounded-r-full bg-red-soft" style={{ opacity: w === 1 ? 1 : 0.45 }} />
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  </Reveal>
                ))}
              </div>
              <p className="mt-5 text-[13px] text-muted">2026 season, all matches. The better figure in each row is highlighted in red.</p>
            </>
          )}
        </Container>
      </main>
    </>
  )
}
