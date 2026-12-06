import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, useSettings, useSponsors, sponsorLogo, type Sponsor } from '@/lib/data'
import { asset, cn } from '@/lib/utils'
import { Container, Headline, InstagramIcon, Stripes, fitSize, type Morph } from './ui'
import { InstallApp } from './InstallApp'
import { HeroParticles } from './HeroParticles'
import { BrandReveal } from './BrandReveal'

const NAV = [
  { to: '/squad', label: 'Squad' },
  { to: '/matches', label: 'Matches' },
  { to: '/stats', label: 'Stats' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/sponsors', label: 'Sponsors' },
]

function LockIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function NoticeBar() {
  const { data } = useSettings()
  // Off unless switched on in Admin → Site notice
  const show = data?.notice_on === 'true'
  const text = data?.notice?.trim()
  if (!show || !text) return null
  return (
    <div className="bg-red text-white">
      <Container className="flex min-h-10 items-center justify-center py-2">
        {show && text ? <p className="eyebrow text-center text-[11px] sm:text-[13px]">{text}</p> : null}
      </Container>
    </div>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <header className="relative z-20">
      <Container className="flex items-center justify-between gap-4 py-3 sm:py-4 lg:pr-[270px]">
        <Link to="/" aria-label="GJ Lions home" className="shrink-0">
          <img data-brand-logo src={asset('images/logo-full.png')} alt="GJ Lions Cricket Club logo" className="h-[76px] w-auto sm:h-[92px] lg:h-[104px]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] font-bold lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('text-navy-deep no-underline decoration-red decoration-[3px] underline-offset-[10px] hover:underline', isActive && 'underline')}>
              {n.label}
            </NavLink>
          ))}
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label={`GJ Lions on Instagram (${INSTAGRAM_HANDLE})`} className="flex h-11 w-11 items-center justify-center rounded-full text-navy-deep hover:bg-navy hover:text-cream">
            <InstagramIcon size={22} />
          </a>
          <NavLink to="/join" className={({ isActive }) => cn('rounded-full px-5 py-3 text-white no-underline', isActive ? 'bg-navy' : 'bg-red hover:bg-red-dark')}>
            Join us
          </NavLink>
        </nav>
        <button
          type="button"
          className="relative z-30 flex h-12 w-12 items-center justify-center rounded-full bg-navy text-cream lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </Container>
      {open && (
        <div id="mobile-menu" className="fixed inset-0 z-20 flex flex-col bg-navy-deep/98 px-6 pb-10 pt-28 lg:hidden">
          <nav aria-label="Main" className="flex flex-col">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('display border-b border-navy-2 py-4 text-[44px] no-underline', isActive ? 'text-red-soft' : 'text-cream')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <Link to="/join" className="mt-8 flex min-h-14 items-center justify-center rounded-full bg-red text-lg font-extrabold text-white no-underline">
            Join us
          </Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="mt-3 flex min-h-14 items-center justify-center gap-2.5 rounded-full border-[1.5px] border-line-2 text-lg font-extrabold text-cream no-underline">
            <InstagramIcon size={22} /> Follow {INSTAGRAM_HANDLE}
          </a>
        </div>
      )}
    </header>
  )
}

/** Cream hero with the kit stripes, used at the top of every page */
export function PageHero({ eyebrow, lines, morph, ratio, intro, children }: { eyebrow: string; lines: string[]; morph?: Morph; ratio?: number; intro?: string; children?: ReactNode }) {
  const fit = ratio ? fitSize(ratio, [64, 96, 160]) : null
  return (
    <div className="px-0 pb-12 pt-6 sm:pb-16 sm:pt-10">
      <Container>
        <div className="max-w-[74%] sm:max-w-[78%]">
          <p className="eyebrow text-red-dark">{eyebrow}</p>
          <Headline
            lines={lines}
            morph={morph}
            className={cn('mt-3 tracking-[-0.5px]', fit ? fit.className : 'text-[64px] sm:text-[96px] lg:text-[120px]')}
            style={fit?.style}
          />
          {intro && <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-[#2E3F54] sm:mt-6 sm:text-[20px]">{intro}</p>}
          {children}
        </div>
      </Container>
    </div>
  )
}

export function Top({ children }: { children: ReactNode }) {
  // Same cream height on every page as on the home page (470 / 560 / 720 px)
  return (
    <section className="relative min-h-[470px] overflow-hidden bg-cream text-navy-deep sm:min-h-[560px] lg:min-h-[720px]">
      <HeroParticles />
      <Stripes />
      <div className="relative">
        <Header />
        {children}
      </div>
    </section>
  )
}

/** Logos as see-through images where we have them, so they sit straight on the cream strip */
const tickerLogo = (p: string) => {
  const m = p.match(/^assets\/images\/sponsors\/(s\d)\.png$/)
  return m ? asset(`images/sponsors/${m[1]}-clear.png`) : sponsorLogo(p)
}
// wide wordmarks sit lower, round and stacked logos a little taller, so they look the same size
const LOGO_SCALE: Record<string, number> = { s1: 1, s2: 1.45, s3: 0.85, s4: 1.4 }

function SponsorTicker({ sponsors }: { sponsors: Sponsor[] }) {
  const item = (s: Sponsor, key: string, hidden = false) => {
    const k = s.logo_path.match(/(s\d)\.png$/)?.[1] ?? ''
    const scale = LOGO_SCALE[k] ?? 1.15
    const img = (
      <img
        src={tickerLogo(s.logo_path)}
        alt={hidden ? '' : `${s.name ?? 'Sponsor'} logo`}
        className="block w-auto max-w-[120px] object-contain sm:max-w-[150px]"
        style={{ height: `calc(var(--logo-h) * ${scale})` }}
        loading="lazy"
      />
    )
    const cls = 'flex shrink-0 items-center rounded-md'
    const a11y = hidden ? { tabIndex: -1, 'aria-hidden': true as const } : {}
    return s.website_url ? (
      <a key={key} href={s.website_url} target="_blank" rel="noreferrer" className={cls} {...a11y}>{img}</a>
    ) : (
      <Link key={key} to="/sponsors" className={cls} {...a11y}>{img}</Link>
    )
  }
  // repeat so one half is always wider than the screen, then slide by exactly half
  const reps = Math.max(2, Math.ceil(8 / sponsors.length))
  const half = Array.from({ length: reps }, (_, r) => sponsors.map((s) => ({ s, r }))).flat()
  return (
    <div className="ticker relative mt-3 overflow-hidden rounded-full bg-cream py-1.5 [--logo-h:17px] sm:py-2 sm:[--logo-h:21px]">
      <div className="ticker-track flex w-max items-center" style={{ ['--ticker-dur' as string]: `${half.length * 4}s` }}>
        {[0, 1].map((h) => (
          <div key={h} className="flex items-center gap-10 pr-10 sm:gap-14 sm:pr-14" aria-hidden={h === 1 || undefined}>
            {half.map(({ s, r }) => item(s, `${h}-${r}-${s.id}`, h === 1 || r > 0))}
          </div>
        ))}
      </div>
      <div className="ticker-static flex-wrap items-center justify-center gap-x-8 gap-y-2 px-5">
        {sponsors.map((s) => item(s, `st-${s.id}`))}
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-cream to-transparent sm:w-12" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-cream to-transparent sm:w-12" />
    </div>
  )
}

function Footer() {
  const { data: sponsors } = useSponsors()
  const onSponsorsPage = useLocation().pathname.replace(/\/$/, '') === '/sponsors'
  return (
    <footer className="mt-20 border-t border-navy-2 sm:mt-28">
      <Container className="flex flex-col gap-8 py-10 sm:py-12">
        {!onSponsorsPage && sponsors && sponsors.length > 0 && (
          <div>
            <p className="eyebrow text-[11px] text-muted sm:text-[12px]">Powering the pride</p>
            <SponsorTicker sponsors={sponsors} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
          <img src={asset('images/logo-full.png')} alt="" className="h-14 w-auto" />
          <span>GJ Lions Cricket Club</span>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="flex min-h-10 items-center gap-2 rounded-full border-[1.5px] border-line-2 px-4 text-xs font-extrabold tracking-wider text-cream no-underline hover:border-cream">
            <InstagramIcon size={16} />
            {INSTAGRAM_HANDLE}
          </a>
          <Link
            to="/admin"
            className="flex min-h-10 items-center gap-1.5 rounded-full border-[1.5px] border-line-2 px-4 text-xs font-extrabold uppercase tracking-wider text-cream no-underline hover:border-cream"
          >
            <LockIcon />
            Admin
          </Link>
          <InstallApp className="flex min-h-10 items-center gap-1.5 rounded-full border-[1.5px] border-line-2 px-4 text-xs font-extrabold uppercase tracking-wider text-cream hover:border-cream" />
        </div>
      </Container>
    </footer>
  )
}

const TITLES: Record<string, string> = {
  '': 'GJ Lions Cricket Club · One club. One pride. One game.',
  squad: 'Squad · GJ Lions Cricket Club',
  matches: 'Matches & results · GJ Lions Cricket Club',
  stats: 'Stats & MVP · GJ Lions Cricket Club',
  gallery: 'Gallery · GJ Lions Cricket Club',
  sponsors: 'Sponsors · GJ Lions Cricket Club',
  join: 'Join the club · GJ Lions Cricket Club',
  compare: 'Compare players · GJ Lions Cricket Club',
}

export function Layout() {
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => {
    const key = loc.pathname.replace(/\/+$/, '').split('/')[1] ?? ''
    if (key === 'squad' && loc.pathname.split('/').filter(Boolean).length > 1) return // player pages set their own
    document.title = TITLES[key] ?? 'GJ Lions Cricket Club'
  }, [loc.pathname])
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-cream focus:px-4 focus:py-2 focus:text-navy-deep">
        Skip to content
      </a>
      <BrandReveal />
      <NoticeBar />
      <Outlet />
      <Footer />
    </div>
  )
}
