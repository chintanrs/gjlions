import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { HyperText } from '@/components/magicui/hyper-text'
import { PageHero, Top } from '@/components/Layout'
import { Avatar, Container, Loading, Reveal, SectionTitle } from '@/components/ui'
import { usePlayers, type Player } from '@/lib/data'
import { cn } from '@/lib/utils'

type P = Player & { stats: NonNullable<Player['stats']> }

interface Board { title: string; note: string; get: (p: P) => number | null; filter?: (p: P) => boolean; low?: boolean; decimals?: number }

const BOARDS: Board[] = [
  { title: 'Most runs', note: 'All 2026 matches', get: (p) => p.stats.batting.runs },
  { title: 'Most wickets', note: 'All 2026 matches', get: (p) => p.stats.bowling.wickets },
  { title: 'Most catches', note: 'Includes catches as keeper', get: (p) => p.stats.fielding.catches },
  { title: 'Most sixes', note: 'All 2026 matches', get: (p) => p.stats.batting.sixes },
  { title: 'Best strike rate', note: 'Min. 100 balls faced', get: (p) => p.stats.batting.strikeRate, filter: (p) => p.stats.batting.balls >= 100, decimals: 1 },
  { title: 'Best economy', note: 'Min. 10 overs bowled', get: (p) => p.stats.bowling.economy, filter: (p) => p.stats.bowling.balls >= 60, low: true, decimals: 2 },
]

function Leaderboard({ b, players }: { b: Board; players: P[] }) {
  const rows = players
    .filter((p) => (b.filter ? b.filter(p) : true) && b.get(p) != null && (b.low || (b.get(p) ?? 0) > 0))
    .sort((x, y) => (b.low ? b.get(x)! - b.get(y)! : b.get(y)! - b.get(x)!))
    .slice(0, 5)
  return (
    <Reveal className="flex-1 basis-[320px]">
      <section className="h-full rounded-[20px] bg-navy p-5 sm:p-7">
        <h2 className="display text-[30px]">{b.title}</h2>
        <p className="mt-1 text-[13px] text-muted">{b.note}</p>
        <ol className="mt-2">
          {rows.map((p, i) => (
            <li key={p.id} className="border-b border-navy-2 last:border-0">
              <Link to={`/squad/${p.slug}`} className="flex min-h-14 items-center gap-3 no-underline">
                <span className="w-5 font-extrabold text-muted">{i + 1}</span>
                <Avatar name={p.name} photo={p.photo} className="h-10 w-10 shrink-0 rounded-full" textClass="text-[17px]" />
                <span className="min-w-0 flex-1 truncate font-extrabold">
                  {i === 0 ? <HyperText>{p.name}</HyperText> : p.name}
                </span>
                <span className={cn('display tabular-nums', i === 0 ? 'text-[36px] text-red-soft' : 'text-[26px]')}>
                  {i === 0 ? <NumberTicker value={b.get(p)!} decimalPlaces={b.decimals ?? 0} /> : b.get(p)!.toFixed(b.decimals ?? 0)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </Reveal>
  )
}

const COLS: { key: string; label: string; get: (p: P) => number | null; fmt?: (p: P) => string }[] = [
  { key: 'm', label: 'Mat', get: (p) => p.stats.matches },
  { key: 'runs', label: 'Runs', get: (p) => p.stats.batting.runs },
  { key: 'hs', label: 'HS', get: (p) => p.stats.batting.highest, fmt: (p) => `${p.stats.batting.highest}${p.stats.batting.highestNotOut ? '*' : ''}` },
  { key: 'avg', label: 'Avg', get: (p) => p.stats.batting.average },
  { key: 'sr', label: 'SR', get: (p) => p.stats.batting.strikeRate },
  { key: '6s', label: '6s', get: (p) => p.stats.batting.sixes },
  { key: 'wk', label: 'Wkts', get: (p) => p.stats.bowling.wickets },
  { key: 'econ', label: 'Econ', get: (p) => p.stats.bowling.economy },
  { key: 'best', label: 'Best', get: (p) => p.stats.bowling.wickets, fmt: (p) => p.stats.bowling.best ?? '—' },
  { key: 'ct', label: 'Ct', get: (p) => p.stats.fielding.catches },
]

export default function Stats() {
  const { data } = usePlayers()
  const players = useMemo(() => (data ?? []).filter((p): p is P => !!p.stats), [data])
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: 'runs', dir: -1 })
  const [all, setAll] = useState(false)
  const col = COLS.find((c) => c.key === sort.key)!
  const sorted = [...players].sort((a, b) => {
    const x = col.get(a), y = col.get(b)
    if (x == null) return 1
    if (y == null) return -1
    return (x - y) * sort.dir
  })
  const rows = all ? sorted : sorted.slice(0, 10)

  return (
    <>
      <Top>
        <PageHero eyebrow="2026 season" lines={['The', 'numbers.']} />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted">Current squad · 2026 season</p>
            <Link to="/compare" className="flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-line-2 px-5 font-extrabold text-cream no-underline hover:border-cream">
              Compare two players →
            </Link>
          </div>
          {!data ? (
            <Loading />
          ) : (
            <div className="mt-6 flex flex-wrap gap-4">
              {BOARDS.map((b) => (
                <Leaderboard key={b.title} b={b} players={players} />
              ))}
            </div>
          )}

          <section className="mt-16">
            <SectionTitle>Every player</SectionTitle>
            <p className="mt-3 text-[15px] text-muted">Tap a column to sort. Swipe sideways on a phone to see every column.</p>
            <div className="mt-5 overflow-x-auto rounded-[20px] bg-navy px-3 py-2 sm:px-5">
              <table className="w-full min-w-[760px] border-collapse text-[15px]">
                <thead>
                  <tr className="border-b-[1.5px] border-line">
                    <th scope="col" className="sticky left-0 bg-navy px-2 py-3 text-left text-xs font-extrabold uppercase tracking-wider text-muted">Player</th>
                    {COLS.map((c) => (
                      <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === -1 ? 'descending' : 'ascending') : 'none'} className="px-1 py-1 text-left">
                        <button
                          type="button"
                          onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? ((-s.dir) as 1 | -1) : c.key === 'econ' ? 1 : -1 }))}
                          className={cn('min-h-11 whitespace-nowrap rounded-md px-1.5 text-xs font-extrabold uppercase tracking-wider', sort.key === c.key ? 'text-cream' : 'text-muted hover:text-cream')}
                        >
                          {c.label} {sort.key === c.key ? (sort.dir === -1 ? '▼' : '▲') : ''}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className="border-b border-navy-2 last:border-0">
                      <th scope="row" className="sticky left-0 bg-navy px-2 py-3 text-left font-extrabold whitespace-nowrap">
                        <Link to={`/squad/${p.slug}`} className="no-underline hover:text-red-soft">{p.name}</Link>
                      </th>
                      {COLS.map((c) => (
                        <td key={c.key} className={cn('px-2.5 py-3 tabular-nums', sort.key === c.key && 'font-extrabold text-cream', sort.key !== c.key && 'text-mist')}>
                          {c.fmt ? c.fmt(p) : (c.get(p) ?? '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!all && sorted.length > 10 && (
              <button type="button" onClick={() => setAll(true)} className="mt-5 min-h-12 rounded-full border-[1.5px] border-line-2 px-6 font-extrabold hover:border-cream">
                Show all {sorted.length} players
              </button>
            )}
          </section>
        </Container>
      </main>
    </>
  )
}
