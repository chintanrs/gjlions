import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, useSettings, useSponsors, sponsorLogo } from '@/lib/data'
import { asset, cn } from '@/lib/utils'
import { Container, Headline, InstagramIcon, Stripes } from './ui'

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
          <img src={asset('images/logo-full.png')} alt="GJ Lions Cricket Club logo" className="h-[76px] w-auto sm:h-[92px] lg:h-[104px]" />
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
export function PageHero({ eyebrow, lines, children }: { eyebrow: string; lines: string[]; children?: ReactNode }) {
  return (
    <div className="px-0 pb-12 pt-6 sm:pb-16 sm:pt-10">
      <Container>
        <div className="max-w-[74%] sm:max-w-[78%]">
          <p className="eyebrow text-red-dark">{eyebrow}</p>
          <Headline lines={lines} className="mt-3 text-[64px] tracking-[-0.5px] sm:text-[96px] lg:text-[120px]" />
          {children}
        </div>
      </Container>
    </div>
  )
}

export function Top({ children }: { children: ReactNode }) {
  // Same cream height on every page as on the home page (430 / 550 / 625 px)
  return (
    <section className="relative min-h-[430px] overflow-hidden bg-cream text-navy-deep sm:min-h-[550px] lg:min-h-[625px]">
      <Stripes />
      <div className="relative">
        <Header />
        {children}
      </div>
    </section>
  )
}

function Footer() {
  const { data: sponsors } = useSponsors()
  return (
    <footer className="mt-20 border-t border-navy-2 sm:mt-28">
      <Container className="flex flex-col gap-8 py-10 sm:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
          <p className="eyebrow mr-3 text-muted">Powering the pride</p>
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            {(sponsors ?? []).map((s) => {
              const img = <img src={sponsorLogo(s.logo_path)} alt={`${s.name ?? 'Sponsor'} logo`} className="max-h-full max-w-full object-contain" loading="lazy" />
              const cls = 'flex h-[72px] items-center justify-center rounded-xl bg-white p-2 sm:w-[150px]'
              return s.website_url ? (
                <a key={s.id} href={s.website_url} target="_blank" rel="noreferrer" className={cls}>{img}</a>
              ) : (
                <Link key={s.id} to="/sponsors" className={cls}>{img}</Link>
              )
            })}
          </div>
        </div>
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
        </div>
      </Container>
    </footer>
  )
}

export function Layout() {
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-cream focus:px-4 focus:py-2 focus:text-navy-deep">
        Skip to content
      </a>
      <NoticeBar />
      <Outlet />
      <Footer />
    </div>
  )
}
