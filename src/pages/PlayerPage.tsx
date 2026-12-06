import { Link, useParams } from 'react-router-dom'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { HyperText } from '@/components/magicui/hyper-text'
import { Top } from '@/components/Layout'
import { Avatar, Container, ExternalIcon, Loading, Reveal } from '@/components/ui'
import { useMatches, usePlayerMatches, usePlayers } from '@/lib/data'
import PlayerInsights from '@/components/PlayerInsights'
import { Badges, roleLabel } from './Squad'
import NotFound from './NotFound'
import { useEffect, useMemo } from 'react'
import { mvpTable } from '@/lib/mvp'
import { ShareCardButton } from '@/components/ShareCard'
import { StarIcon } from './Matches'

function Block({ title, lead, leadLabel, rows, decimals = 0 }: { title: string; lead: number; leadLabel: string; rows: [string, string | number | null][]; decimals?: number }) {
  return (
    <Reveal className="flex-1 basis-[300px]">
      <section className="h-full rounded-[20px] bg-navy p-6 sm:p-7">
        <h2 className="display text-[30px]">{title}</h2>
        <p className="mt-3 flex items-baseline gap-2.5">
          <span className="display text-[80px] text-red-soft sm:text-[88px]"><NumberTicker value={lead} decimalPlaces={decimals} /></span>
          <span className="font-bold text-mist">{leadLabel}</span>
        </p>
        <dl className="mt-3">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-navy-2 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="m-0 font-extrabold tabular-nums">{v ?? '—'}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Reveal>
  )
}

const tidyStyle = (s: string | null) =>
  s ? s.replace(/^(Right|Left) Handed Bat$/i, '$1-handed bat').replace(/^(Right|Left) Arm /i, '$1-arm ').replace(/(-arm )(.)/, (_m, a, b) => a + b.toLowerCase()) : null

export default function PlayerPage() {
  const { slug } = useParams()
  const { data: players } = usePlayers()
  const { data: allPm } = usePlayerMatches()
  const { data: matches } = useMatches()
  const cid = players?.find((x) => x.slug === slug)?.cricheroes_id
  const mvp = useMemo(() => {
    if (!allPm || !cid) return null
    const table = mvpTable(allPm, 'all')
    const i = table.findIndex((r) => r.pid === String(cid))
    return i < 0 ? null : { ...table[i], rank: i + 1 }
  }, [allPm, cid])
  const p0 = players?.find((x) => x.slug === slug)
  const extras = useMemo(
    () => ({ season: '2026', potm: mvp?.potm ?? 0, mvp: mvp?.pts ?? null, mvpRank: mvp?.rank ?? null, role: p0 ? roleLabel(p0.role) : '' }),
    [mvp, p0]
  )
  useEffect(() => {
    if (p0) document.title = `${p0.name} · GJ Lions Cricket Club`
  }, [p0])
  if (!players)
    return (
      <>
        <Top><Loading /></Top>
      </>
    )
  const p = players.find((x) => x.slug === slug)
  if (!p) return <NotFound />
  const s = p.stats
  const first = p.name.split(' ')[0]
  const details = [roleLabel(p.role), tidyStyle(p.batting_style), p.bowling_style !== "Doesn't bowl" && tidyStyle(p.bowling_style)].filter(Boolean).join(' · ')

  return (
    <>
      <Top>
        <Container className="pb-12 pt-6 sm:pb-16 sm:pt-10">
          <div className="flex max-w-[74%] flex-col gap-6 sm:max-w-[80%] sm:flex-row sm:items-start sm:gap-8">
            <Avatar name={p.name} photo={p.photo} className="h-[120px] w-[120px] shrink-0 rounded-full bg-navy text-cream ring-4 ring-cream sm:h-[168px] sm:w-[168px]" textClass="text-[56px] sm:text-[76px]" />
            <div className="min-w-0">
              <p className="eyebrow flex items-center gap-3 text-red-dark">
                Player profile {p.shirt_number != null && <span className="text-navy-deep">· #{p.shirt_number}</span>}
                <Badges p={p} />
              </p>
              <h1 className="display mt-2 text-[56px] sm:text-[96px] lg:text-[112px]">
                <HyperText as="span" duration={1000} className="whitespace-normal">{p.name}</HyperText>
              </h1>
              <p className="mt-3 text-[16px] font-bold sm:text-lg">{details}</p>
              {p.bio && (
                <div className="mt-5 sm:mt-6">
                  <p className="eyebrow text-red-dark">Scouting report</p>
                  <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-[#2E3F54] sm:text-[18px]">{p.bio}</p>
                </div>
              )}
            </div>
          </div>
        </Container>
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          {s ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-muted">
                  2026 season · <NumberTicker value={s.matches} /> matches
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <ShareCardButton player={p} extras={extras} />
                  <Link to={`/compare?a=${p.slug}`} className="flex min-h-11 items-center gap-1 font-extrabold text-red-soft no-underline hover:text-cream">
                    Compare with another player →
                  </Link>
                  {p.cricheroesUrl && (
                    <a href={p.cricheroesUrl} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1 font-extrabold text-red-soft hover:text-cream">
                      View on CricHeroes <ExternalIcon />
                    </a>
                  )}
                </div>
              </div>
              {mvp && (
                <Reveal>
                  <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-[20px] border-[1.5px] border-gold px-5 py-4 sm:px-7">
                    <p className="flex items-baseline gap-2.5">
                      <span className="display text-[44px] text-gold"><NumberTicker value={mvp.pts} /></span>
                      <span className="font-bold text-mist">MVP points{mvp.rank <= 3 ? ` · #${mvp.rank} in the club` : ''}</span>
                    </p>
                    {mvp.potm > 0 && (
                      <p className="flex items-center gap-2 font-extrabold text-cream">
                        <span className="text-gold"><StarIcon size={18} /></span>
                        {mvp.potm}× Player of the Match
                      </p>
                    )}
                    <Link to="/stats" className="ml-auto flex min-h-11 items-center text-sm font-extrabold text-red-soft no-underline hover:text-cream">How points work →</Link>
                  </div>
                </Reveal>
              )}
              <div className="mt-4 flex flex-wrap gap-4">
                <Block
                  title="Batting"
                  lead={s.batting.runs}
                  leadLabel="runs"
                  rows={[
                    ['Innings', s.batting.innings],
                    ['Highest score', `${s.batting.highest}${s.batting.highestNotOut ? '*' : ''}`],
                    ['Average', s.batting.average],
                    ['Strike rate', s.batting.strikeRate],
                    ['Fours / sixes', `${s.batting.fours} / ${s.batting.sixes}`],
                    ['30s / 50s', `${s.batting.thirties} / ${s.batting.fifties}`],
                  ]}
                />
                <Block
                  title="Bowling"
                  lead={s.bowling.wickets}
                  leadLabel="wickets"
                  rows={[
                    ['Overs', s.bowling.overs],
                    ['Best', s.bowling.best],
                    ['Economy', s.bowling.economy],
                    ['Average', s.bowling.average],
                    ['3-wicket hauls', s.bowling.threeWickets],
                    ['Maidens', s.bowling.maidens],
                  ]}
                />
                <Block
                  title="Fielding"
                  lead={s.fielding.catches}
                  leadLabel="catches"
                  rows={[
                    ['Stumpings', s.fielding.stumpings],
                    ['Run outs', s.fielding.runOuts],
                  ]}
                />
              </div>
              {allPm && matches && p.cricheroes_id && allPm[String(p.cricheroes_id)]?.length ? (
                <PlayerInsights pm={allPm[String(p.cricheroes_id)]} matches={matches} first={first} catches={s.fielding.catches} />
              ) : null}
            </>
          ) : (
            <p className="rounded-[20px] bg-navy p-8 text-mist">No matches yet. Stats show here after {first}'s first game.</p>
          )}

          <Link to="/squad" className="mt-12 inline-flex min-h-11 items-center font-extrabold text-red-soft hover:text-cream">
            ← Back to the squad
          </Link>
        </Container>
      </main>
    </>
  )
}
