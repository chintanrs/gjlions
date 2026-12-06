import { Link } from 'react-router-dom'
import { NumberTicker } from '@/components/magicui/number-ticker'
import { HyperText } from '@/components/magicui/hyper-text'
import { Top } from '@/components/Layout'
import { ArrowIcon, Avatar, Container, Headline, Reveal, SectionTitle, fitSize } from '@/components/ui'

const HOME_FIT = fitSize(5.095, [50, 84, 149])
import { fmtDate, useFixtures, useMatches, usePlayers, type Player } from '@/lib/data'
import { ResultCard } from './Matches'
import { usePotm } from '@/lib/usePotm'

type Cat = { label: string; get: (p: Player) => number | null; unit: string; ok?: (p: Player) => boolean; low?: boolean; decimals?: number }
const CATS: Cat[] = [
  { label: 'Most runs', get: (p) => p.stats!.batting.runs, unit: 'runs' },
  { label: 'Most wickets', get: (p) => p.stats!.bowling.wickets, unit: 'wickets' },
  { label: 'Most catches', get: (p) => p.stats!.fielding.catches, unit: 'catches' },
  { label: 'Best strike rate', get: (p) => p.stats!.batting.strikeRate, unit: 'strike rate', ok: (p) => p.stats!.batting.balls >= 100, decimals: 1 },
  { label: 'Most sixes', get: (p) => p.stats!.batting.sixes, unit: 'sixes' },
  { label: 'Best economy', get: (p) => p.stats!.bowling.economy, unit: 'economy', ok: (p) => p.stats!.bowling.balls >= 60, low: true, decimals: 2 },
]

/** Four different players, each shown for a category they lead (or share the lead in). */
function seasonLeaders(players: Player[]) {
  const used = new Set<string>()
  const out: { label: string; p: Player; value: number; unit: string; decimals: number }[] = []
  for (const c of CATS) {
    if (out.length === 4) break
    const pool = players.filter((p) => p.stats && c.get(p) != null && (!c.ok || c.ok(p)))
    if (!pool.length) continue
    const best = c.low ? Math.min(...pool.map((p) => c.get(p)!)) : Math.max(...pool.map((p) => c.get(p)!))
    const leaders = pool.filter((p) => c.get(p) === best)
    const pick = leaders.find((p) => !used.has(p.id))
    if (!pick) continue
    used.add(pick.id)
    out.push({ label: leaders.length > 1 ? `${c.label} (joint)` : c.label, p: pick, value: best, unit: c.unit, decimals: c.decimals ?? 0 })
  }
  return out
}

export default function Home() {
  const { data: players } = usePlayers()
  const { data: matches } = useMatches()
  const { data: fixtures } = useFixtures()
  const potm = usePotm()
  const next = fixtures?.[0]

  const leaders = players ? seasonLeaders(players) : []

  return (
    <>
      <Top>
        <Container className="pb-14 pt-4 sm:pb-20 sm:pt-10">
          <div className="max-w-[74%] sm:max-w-[80%]">
            <p className="eyebrow text-red-dark">Built on passion. United by cricket.</p>
            <Headline
              lines={['One club.', 'One pride.']}
              morph={{ prefix: 'One', words: ['game.', 'team.', 'family.', 'roar.', 'dream.', 'spirit.', 'heart.', 'goal.', 'mission.', 'legacy.'] }}
              className={`mt-3 tracking-[-0.5px] ${HOME_FIT.className}`}
              style={HOME_FIT.style}
            />
            <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-[#2E3F54] sm:mt-6 sm:text-[20px]">A club built by friends, for everyone who loves the game.</p>
            <p className="mt-4 text-[13px] font-extrabold uppercase tracking-[0.12em] sm:mt-5 sm:text-[19px]">GJ Lions Cricket Club · EST. 2026</p>
          </div>
        </Container>
      </Top>

      {next && (
        <section className="bg-navy">
          <Container className="flex flex-col gap-3 py-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-7">
            <p className="eyebrow text-red-soft">Next match</p>
            <p className="display flex-1 text-[30px] sm:text-[36px]">GJ Lions vs {next.opponent}</p>
            <p className="text-mist">
              {fmtDate(next.match_date)}
              {next.start_time ? ` · ${next.start_time}` : ''}
              {next.ground ? ` · ${next.ground}` : ''}
            </p>
          </Container>
        </section>
      )}

      <main id="main">
        <Container>
          <section className="pt-16 sm:pt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionTitle>Meet the pride</SectionTitle>
              <Link to="/squad" className="flex items-center gap-2 font-extrabold text-red-soft no-underline hover:text-cream">Full squad <ArrowIcon /></Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {leaders.map(({ label, p, value, unit, decimals }, i) => (
                  <Reveal key={p.id} delay={i * 0.06}>
                    <Link to={`/squad/${p.slug}`} className="group block overflow-hidden rounded-2xl bg-navy no-underline">
                      <div className="relative flex h-[140px] items-center justify-center overflow-hidden bg-navy-2 sm:h-[180px]">
                        <span aria-hidden="true" className="stripe right-[30px] w-[26px] bg-red" />
                        <span aria-hidden="true" className="stripe right-[-14px] w-[30px] bg-navy-deep" />
                        <Avatar name={p.name} photo={p.photo} className="relative h-full w-full bg-transparent text-cream" textClass="text-[60px] sm:text-[84px]" />
                        <span className="eyebrow absolute left-2.5 top-2.5 max-w-[calc(100%-20px)] rounded-full bg-navy-deep/85 px-2.5 py-1 text-[9.5px] text-gold sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-[11px]">{label}</span>
                      </div>
                      <div className="p-3 pb-4 sm:p-4 sm:pb-5">
                        <HyperText className="whitespace-normal text-[15px] font-extrabold leading-snug sm:text-lg">{p.name}</HyperText>
                        <p className="mt-1 text-sm text-muted">
                          <span className="font-extrabold text-cream"><NumberTicker value={value} decimalPlaces={decimals} /></span> {unit}
                        </p>
                      </div>
                    </Link>
                  </Reveal>
              ))}
            </div>
          </section>

          <section className="pt-16 sm:pt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionTitle>Recent results</SectionTitle>
              <Link to="/matches" className="flex items-center gap-2 font-extrabold text-red-soft no-underline hover:text-cream">All results <ArrowIcon /></Link>
            </div>
            <div className="mt-8 grid gap-3 md:grid-cols-2">
              {(matches ?? []).slice(0, 4).map((m) => (
                <ResultCard key={m.id} m={m} compact potm={potm.get(m.id)} />
              ))}
            </div>
          </section>

          <section className="mt-16 flex flex-col gap-7 rounded-[20px] border-[1.5px] border-red p-7 sm:mt-24 sm:flex-row sm:items-center sm:justify-between sm:p-12">
            <div>
              <Headline as="h2" lines={['Join the pride.']} className="text-[56px] text-red-soft sm:text-[88px]" />
              <p className="mt-4 max-w-[480px] text-[17px] leading-relaxed text-mist">New players of every level welcome.</p>
            </div>
            <Link to="/join" className="flex min-h-14 items-center justify-center gap-3 rounded-full bg-red px-8 text-[17px] font-extrabold text-white no-underline hover:bg-red-dark">
              Join GJ Lions <ArrowIcon />
            </Link>
          </section>
        </Container>
      </main>
    </>
  )
}

