import { useState } from 'react'
import { Link } from 'react-router-dom'
import { HyperText } from '@/components/magicui/hyper-text'
import { PageHero, Top } from '@/components/Layout'
import { Avatar, Container, Loading, Pill, Reveal } from '@/components/ui'
import { usePlayers, type Player } from '@/lib/data'

const GROUPS = [
  ['all', 'Everyone'],
  ['bat', 'Batters'],
  ['bowl', 'Bowlers'],
  ['ar', 'All-rounders'],
] as const

const roleGroup = (r: string | null) => {
  const x = (r ?? '').toLowerCase()
  if (x.includes('all')) return 'ar'
  if (x.includes('bowl')) return 'bowl'
  if (x.includes('bat') || x.includes('keep')) return 'bat'
  return 'other'
}

export const roleLabel = (r: string | null) => (r ? r.replace(/^Allrounder$/i, 'All-rounder') : 'Player')

export function Badges({ p }: { p: Player }) {
  const b = [p.is_captain && 'C', p.is_vice_captain && 'VC', p.is_keeper && 'WK'].filter(Boolean) as string[]
  if (!b.length) return null
  return (
    <span className="flex gap-1">
      {b.map((x) => (
        <span key={x} title={x === 'C' ? 'Captain' : x === 'VC' ? 'Vice-captain' : 'Wicket-keeper'} className="rounded-md bg-gold px-1.5 py-0.5 text-[11px] font-extrabold text-navy-deep">
          {x}
        </span>
      ))}
    </span>
  )
}

export default function Squad() {
  const { data: players } = usePlayers()
  const [g, setG] = useState<(typeof GROUPS)[number][0]>('all')
  const list = (players ?? []).filter((p) => g === 'all' || roleGroup(p.role) === g)

  return (
    <>
      <Top>
        <PageHero eyebrow="The squad · 2026" lines={['Meet the']} morph={{ words: ['pride.', 'lions.', 'squad.', 'team.', 'family.', 'batters.', 'bowlers.', 'keepers.', 'captains.', 'legends.'] }} ratio={3.83} intro="Batters, bowlers, keepers and all-rounders. One pride." />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <p className="text-muted">{players ? `${players.length} players · tap a player for their stats` : ''}</p>
            <div role="group" aria-label="Filter by role" className="flex flex-wrap gap-2">
              {GROUPS.map(([k, l]) => (
                <Pill key={k} active={g === k} onClick={() => setG(k)}>{l}</Pill>
              ))}
            </div>
          </div>
          {!players ? (
            <Loading />
          ) : (
            <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {list.map((p, i) => (
                <Reveal key={p.id} delay={(i % 4) * 0.05}>
                  <Link to={`/squad/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-navy no-underline transition-transform hover:-translate-y-1">
                    <div className="relative flex aspect-[4/3.4] items-center justify-center overflow-hidden bg-navy-2 sm:aspect-[4/3]">
                      {!p.photo && (
                        <>
                          <span aria-hidden="true" className="stripe right-[22%] w-[10%] bg-red" />
                          <span aria-hidden="true" className="stripe right-[-6%] w-[12%] bg-navy-deep" />
                        </>
                      )}
                      <Avatar name={p.name} photo={p.photo} className="relative h-full w-full bg-transparent text-cream" textClass="text-[56px] sm:text-[84px]" />
                      {p.shirt_number != null && (
                        <span className="display absolute left-3 top-2 text-[34px] text-red-soft sm:text-[44px]">{p.shirt_number}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      <div className="flex items-start justify-between gap-2">
                        <HyperText className="min-w-0 whitespace-normal text-[15px] font-extrabold leading-snug sm:text-lg">
                          {p.name}
                        </HyperText>
                        <Badges p={p} />
                      </div>
                      <p className="eyebrow mt-1.5 text-[11px] tracking-wider text-red-soft">{roleLabel(p.role)}</p>
                      <p className="mt-2 text-[13px] text-muted sm:text-sm">
                        {p.stats ? `${p.stats.matches} matches · ${p.stats.batting.runs} runs · ${p.stats.bowling.wickets} wkts` : 'No matches yet'}
                      </p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          )}
        </Container>
      </main>
    </>
  )
}
