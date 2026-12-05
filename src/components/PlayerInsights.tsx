import { useEffect, useRef, useState } from 'react'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { Reveal, SectionTitle } from '@/components/ui'
import type { Match, PlayerMatch } from '@/lib/data'
import {
  bestBowling, bestInnings, chronological, dismissals, lastInnings, milestones, oversText, runsByOpponent,
  shareOfTeamRuns, shortDate, teamWicketsShare, type Milestone,
} from '@/lib/form'
import { cn } from '@/lib/utils'

const scorecard = (id: number) => `https://cricheroes.com/scorecard/${id}/scorecard`
const runsText = (x: PlayerMatch) => `${x.bat!.r}${x.bat!.out === 'NO' ? '*' : ''}`

function Card({ title, note, children, className }: { title: string; note?: string; children: React.ReactNode; className?: string }) {
  return (
    <Reveal className={cn('flex-1 basis-[320px]', className)}>
      <section className="h-full rounded-[20px] bg-navy p-5 sm:p-7">
        <h3 className="display text-[28px]">{title}</h3>
        {note && <p className="mt-1 text-[13px] text-muted">{note}</p>}
        <div className="mt-4">{children}</div>
      </section>
    </Reveal>
  )
}

/* ---------- last 5 innings ---------- */
function FormStrip({ pm }: { pm: PlayerMatch[] }) {
  const last = lastInnings(pm, 5)
  const strip = useRef<HTMLOListElement>(null)
  // on phones the strip scrolls sideways: start at the latest innings
  useEffect(() => {
    const el = strip.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [last.length])
  if (!last.length) return null
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="display text-[28px]">Last {last.length} innings</h3>
        <span className="text-[13px] text-muted">oldest → latest</span>
      </div>
      <ol ref={strip} className="-mx-5 mt-4 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
        {last.map((x, i) => {
          const latest = i === last.length - 1
          return (
            <li key={x.m} className="min-w-[132px] snap-start sm:min-w-0">
              <a href={scorecard(x.m)} target="_blank" rel="noreferrer" className={cn('flex h-full flex-col rounded-2xl p-4 no-underline', latest ? 'bg-cream text-navy-deep' : 'bg-navy text-cream hover:bg-navy-2')}>
                <span className="flex items-center justify-between gap-2">
                  <span className={cn('text-[12px] font-bold', latest ? 'text-red-dark' : 'text-muted')}>{shortDate(x.d)}</span>
                  <span title={x.res === 'W' ? 'Won' : 'Lost'} className={cn('rounded px-1.5 text-[11px] font-extrabold', x.res === 'W' ? 'bg-red text-white' : latest ? 'bg-navy-deep/10' : 'bg-line')}>
                    {x.res}
                  </span>
                </span>
                <span className="display mt-2 text-[48px] leading-none">
                  {runsText(x)}
                </span>
                <span className={cn('text-[13px]', latest ? 'text-navy-deep/75' : 'text-mist')}>({x.bat!.b} balls)</span>
                {x.bowl && x.bowl.b > 0 && (
                  <span className={cn('mt-1.5 text-[13px] font-bold', latest ? 'text-navy-deep' : 'text-cream')}>
                    {x.bowl.w}/{x.bowl.r} <span className="font-medium opacity-75">({oversText(x.bowl.b)} ov)</span>
                  </span>
                )}
                <span className={cn('mt-auto truncate pt-2 text-[12px]', latest ? 'text-navy-deep/75' : 'text-muted')}>vs {x.opp}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/* ---------- per-match bar chart (one series, hover / tap for the match) ---------- */
function MatchBars({ items, value, label, color, tip, avgLabel }: {
  items: PlayerMatch[]; value: (x: PlayerMatch) => number; label: string; color: string; tip: (x: PlayerMatch) => string; avgLabel: string
}) {
  const [hi, setHi] = useState<number | null>(null)
  const vals = items.map(value)
  const max = Math.max(1, ...vals)
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0
  const h = 170
  return (
    <div>
      <div className="relative" style={{ height: h + 24 }} onMouseLeave={() => setHi(null)}>
        <span className="absolute left-0 top-0 text-[11px] font-bold text-muted">{max}</span>
        {/* grid: baseline + average */}
        <div className="absolute inset-x-0 border-t border-line" style={{ top: 24 + h }} aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 z-[5] border-t border-dashed border-cream/60" style={{ top: 24 + h - (avg / max) * h }} aria-hidden="true">
          <span className="absolute -top-[19px] left-0 rounded bg-navy px-1.5 text-[11px] font-bold text-cream">{avgLabel} {avg.toFixed(1)}</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-[2px]" style={{ height: h }}>
          {items.map((x, i) => {
            const v = vals[i]
            return (
              <button
                key={x.m}
                type="button"
                aria-label={`${shortDate(x.d)} vs ${x.opp}: ${tip(x)}`}
                onMouseEnter={() => setHi(i)}
                onFocus={() => setHi(i)}
                onClick={() => setHi(i)}
                className="relative flex h-full min-w-0 flex-1 items-end"
              >
                <span
                  className="block w-full rounded-t-[4px] transition-opacity"
                  style={{ height: v ? Math.max(3, (v / max) * h) : 2, background: v ? color : 'var(--color-line)', opacity: hi === null || hi === i ? 1 : 0.45 }}
                />
              </button>
            )
          })}
        </div>
        {hi !== null && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-cream px-3 py-2 text-[13px] text-navy-deep shadow-lg"
            style={{ left: `clamp(70px, ${((hi + 0.5) / items.length) * 100}%, calc(100% - 70px))`, top: 0 }}
          >
            <b>{tip(items[hi])}</b>
            <span className="block text-[12px] text-navy-deep/70">{shortDate(items[hi].d)} · vs {items[hi].opp}</span>
          </div>
        )}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] font-bold text-muted">
        <span>{items.length ? shortDate(items[0].d) : ''}</span>
        <span>{label}</span>
        <span>{items.length ? shortDate(items[items.length - 1].d) : ''}</span>
      </div>
    </div>
  )
}

/* ---------- horizontal bars (dismissals, opponents) ---------- */
function HBars({ rows }: { rows: { label: string; value: number; sub?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-3 text-[14px]">
          <span className="truncate text-mist">{r.label}</span>
          <span className="h-3 rounded-r-[4px] bg-navy-2">
            <span className="block h-3 rounded-r-[4px] bg-red-soft" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="min-w-[2.5rem] text-right font-extrabold tabular-nums">
            {r.value}
            {r.sub && <span className="ml-1 text-[12px] font-medium text-muted">{r.sub}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function BestList({ items, text, sub }: { items: PlayerMatch[]; text: (x: PlayerMatch) => string; sub: (x: PlayerMatch) => string }) {
  if (!items.length) return <p className="text-mist">None yet.</p>
  return (
    <ol className="flex flex-col">
      {items.map((x, i) => (
        <li key={x.m} className="border-b border-navy-2 last:border-0">
          <a href={scorecard(x.m)} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 py-2 no-underline hover:text-red-soft">
            <span className={cn('display w-[86px] shrink-0 text-[34px] leading-none', i === 0 ? 'text-red-soft' : 'text-cream')}>{text(x)}</span>
            <span className="min-w-0 text-[14px] leading-snug">
              <span className="block truncate font-extrabold">vs {x.opp}</span>
              <span className="text-muted">{sub(x)} · {shortDate(x.d)}</span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  )
}

function MilestoneBadges({ list }: { list: Milestone[] }) {
  if (!list.length) return <p className="text-mist">The first milestone is on its way.</p>
  return (
    <ul className="grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 lg:grid-cols-3">
      {list.map((m) => (
        <li key={m.id} className={cn('flex items-center gap-3 rounded-2xl p-3.5', m.done ? 'bg-navy-2' : 'border-[1.5px] border-dashed border-line')}>
          <span aria-hidden="true" className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', m.done ? 'bg-gold text-navy-deep' : 'bg-navy-deep text-muted')}>
            {m.done ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{m.label}</span>
            {m.done && m.when && <span className="block truncate text-[12px] text-muted">{shortDate(m.when.d)} · vs {m.when.opp}</span>}
            {m.done && !m.when && <span className="block text-[12px] text-muted">Reached this season</span>}
            {!m.done && m.progress && (
              <span className="mt-1.5 block">
                <span className="block h-1.5 rounded-full bg-navy-deep">
                  <span className="block h-1.5 rounded-full bg-gold" style={{ width: `${Math.min(100, (m.progress[0] / m.progress[1]) * 100)}%` }} />
                </span>
                <span className="mt-1 block text-[12px] text-muted">{m.progress[0]} of {m.progress[1]}</span>
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function PlayerInsights({ pm, matches, first, catches }: { pm: PlayerMatch[]; matches: Match[]; first: string; catches: number }) {
  const ch = chronological(pm)
  const bat = ch.filter((x) => x.bat)
  const bowled = ch.filter((x) => x.bowl && x.bowl.b > 0)
  const out = dismissals(pm)
  const opps = runsByOpponent(pm)
  const share = shareOfTeamRuns(pm, matches)
  const wshare = teamWicketsShare(pm, matches)
  const ms = milestones(pm, catches)
  const bi = bestInnings(pm)
  const bb = bestBowling(pm)

  return (
    <div className="mt-14 flex flex-col gap-14">
      <FormStrip pm={pm} />

      {share && (
        <Reveal>
          <section className="flex flex-col gap-6 rounded-[20px] border-[1.5px] border-gold p-6 sm:flex-row sm:items-center sm:gap-10 sm:p-8">
            <p className="flex items-baseline gap-2">
              <span className="display text-[72px] text-gold sm:text-[88px]"><NumberTicker value={share.pct} decimalPlaces={1} /></span>
              <span className="display text-[40px] text-gold">%</span>
            </p>
            <p className="text-[17px] leading-relaxed text-mist">
              {first} scored <b className="text-cream">{share.pct.toFixed(1)}% of the team's runs</b> this season ({share.runs} of {share.teamRuns.toLocaleString()}).
              {wshare && wshare.w > 0 && (
                <> With the ball, {wshare.w} of the team's {wshare.teamW} wickets: <b className="text-cream">{wshare.pct.toFixed(1)}%</b>.</>
              )}
            </p>
          </section>
        </Reveal>
      )}

      <div className="flex flex-wrap gap-4">
        {bat.length > 0 && (
          <Card title="Runs per match" note="Each bar is one innings. Tap a bar for the match.">
            <MatchBars items={bat} value={(x) => x.bat!.r} label="runs" color="var(--color-red-soft)" tip={(x) => `${runsText(x)} (${x.bat!.b})`} avgLabel="avg" />
          </Card>
        )}
        {bowled.length > 0 && (
          <Card title="Wickets per match" note="Each bar is one match bowled. Tap a bar for the match.">
            <MatchBars items={bowled} value={(x) => x.bowl!.w} label="wickets" color="var(--color-gold)" tip={(x) => `${x.bowl!.w}/${x.bowl!.r} (${oversText(x.bowl!.b)} ov)`} avgLabel="avg" />
          </Card>
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        <Card title="Best innings" note="Tap for the scorecard">
          <BestList items={bi} text={runsText} sub={(x) => `${x.bat!.b} balls, ${x.bat!['4s']}×4, ${x.bat!['6s']}×6`} />
        </Card>
        <Card title="Best bowling" note="Tap for the scorecard">
          <BestList items={bb} text={(x) => `${x.bowl!.w}/${x.bowl!.r}`} sub={(x) => `${oversText(x.bowl!.b)} overs`} />
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        {out.total > 0 && (
          <Card title="How they got out" note={`${out.total} dismissals${out.notOut ? ` · not out ${out.notOut} time${out.notOut > 1 ? 's' : ''}` : ''}`}>
            <HBars rows={out.rows.map((r) => ({ label: r.label, value: r.value }))} />
          </Card>
        )}
        {opps.length > 0 && (
          <Card title="Runs against each team" note="Top opponents by runs">
            <HBars rows={opps.map((o) => ({ label: o.name, value: o.runs, sub: `(${o.inns} inn)` }))} />
          </Card>
        )}
      </div>

      <section>
        <SectionTitle>Milestones</SectionTitle>
        <div className="mt-5">
          <MilestoneBadges list={ms} />
        </div>
      </section>

      <details className="group rounded-[20px] bg-navy p-5 sm:p-7">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-extrabold">
          Every match, line by line
          <span aria-hidden="true" className="transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-[14px]">
            <thead>
              <tr className="border-b-[1.5px] border-line text-left text-[12px] font-extrabold uppercase tracking-wider text-muted">
                <th scope="col" className="py-2 pr-3">Date</th>
                <th scope="col" className="py-2 pr-3">Opponent</th>
                <th scope="col" className="py-2 pr-3 text-right">Batting</th>
                <th scope="col" className="py-2 pr-3 text-right">Bowling</th>
                <th scope="col" className="py-2 text-right">Result</th>
              </tr>
            </thead>
            <tbody>
              {[...ch].reverse().map((x) => (
                <tr key={x.m} className="border-b border-navy-2 last:border-0">
                  <td className="whitespace-nowrap py-2.5 pr-3 text-mist">{shortDate(x.d)}</td>
                  <td className="py-2.5 pr-3">
                    <a href={scorecard(x.m)} target="_blank" rel="noreferrer" className="hover:text-red-soft">{x.opp}</a>
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-3 text-right tabular-nums">{x.bat ? `${runsText(x)} (${x.bat.b})` : <span className="text-muted">DNB</span>}</td>
                  <td className="whitespace-nowrap py-2.5 pr-3 text-right tabular-nums">{x.bowl && x.bowl.b > 0 ? `${x.bowl.w}/${x.bowl.r} (${oversText(x.bowl.b)})` : <span className="text-muted">—</span>}</td>
                  <td className={cn('py-2.5 text-right font-extrabold', x.res === 'W' ? 'text-red-soft' : 'text-muted')}>{x.res === 'W' ? 'Won' : 'Lost'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
