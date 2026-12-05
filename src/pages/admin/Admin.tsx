import { supabase } from '@/lib/supabase'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { clearCache} from '@/lib/data'
import { asset, cn } from '@/lib/utils'
import { Container, Headline, Stripes } from '@/components/ui'
import { ToastProvider, btnRed, inp } from './kit'
import SquadTab from './SquadTab'
import GalleryTab from './GalleryTab'
import SponsorsTab from './SponsorsTab'
import FixturesTab from './FixturesTab'
import NoticeTab from './NoticeTab'

const TABS = [
  ['squad', 'Squad', SquadTab],
  ['gallery', 'Gallery', GalleryTab],
  ['sponsors', 'Sponsors', SponsorsTab],
  ['fixtures', 'Fixtures', FixturesTab],
  ['notice', 'Site notice', NoticeTab],
] as const
type TabKey = (typeof TABS)[number][0]

function Login({ recovery }: { recovery: boolean }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'login' | 'forgot'>('login')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (recovery) {
      const { error } = await supabase.auth.updateUser({ password })
      setMsg(error ? { text: error.message, bad: true } : { text: 'Password updated. You are logged in.' })
      if (!error) setTimeout(() => window.location.replace(window.location.pathname), 1200)
    } else if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/admin' })
      setMsg(error ? { text: error.message, bad: true } : { text: 'If that email is the admin account, a reset link is on its way.' })
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ text: 'That email and password did not match.', bad: true })
    }
    setBusy(false)
  }

  return (
    <div className="relative min-h-svh overflow-hidden bg-cream text-navy-deep">
      <Stripes />
      <Container className="relative">
        <header className="flex items-center gap-3 py-4">
          <Link to="/"><img src={asset('images/logo-full.png')} alt="GJ Lions Cricket Club logo" className="h-[88px] w-auto sm:h-[112px]" /></Link>
          <span className="rounded-full bg-navy px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.15em] text-cream">Admin</span>
        </header>
        <div className="flex flex-col gap-10 pb-16 pt-6 lg:flex-row lg:items-center lg:gap-14 lg:pt-12">
          <div className="max-w-[75%] flex-1">
            <p className="eyebrow text-red-dark">Club admin</p>
            <Headline lines={['Locker', 'room.']} className="mt-3 text-[80px] sm:text-[120px]" />
          </div>
          <form onSubmit={submit} className="flex w-full max-w-[440px] flex-col gap-4 rounded-[20px] bg-navy p-6 text-cream sm:p-10">
            <h2 className="display text-[40px]">{recovery ? 'New password' : mode === 'forgot' ? 'Reset password' : 'Log in'}</h2>
            {!recovery && (
              <label className="flex flex-col gap-2 text-[13px] font-bold text-mist">
                Email
                <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inp} placeholder="you@example.com" />
              </label>
            )}
            {(recovery || mode === 'login') && (
              <label className="flex flex-col gap-2 text-[13px] font-bold text-mist">
                {recovery ? 'New password' : 'Password'}
                <input type="password" required minLength={recovery ? 8 : undefined} autoComplete={recovery ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} className={inp} />
              </label>
            )}
            <button type="submit" disabled={busy} className={cn(btnRed, 'mt-1 min-h-14')}>
              {busy ? 'Please wait…' : recovery ? 'Save new password' : mode === 'forgot' ? 'Email me a reset link' : 'Log in'}
            </button>
            {msg && <p role="status" className={cn('rounded-xl p-3 text-sm', msg.bad ? 'bg-red/20 text-cream' : 'bg-cream text-navy-deep')}>{msg.text}</p>}
            {!recovery && (
              <button type="button" onClick={() => { setMode(mode === 'login' ? 'forgot' : 'login'); setMsg(null) }} className="min-h-11 text-sm font-extrabold text-red-soft underline">
                {mode === 'login' ? 'Forgot password? Email me a reset link' : 'Back to log in'}
              </button>
            )}
            <p className="border-t border-navy-2 pt-4 text-[13px] leading-relaxed text-muted">Only the club admin account can log in. There's no sign-up.</p>
          </form>
        </div>
      </Container>
    </div>
  )
}

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [recovery, setRecovery] = useState(false)
  const [tab, setTab] = useState<TabKey>('squad')

  useEffect(() => {
    document.title = 'Admin · GJ Lions'
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="p-10 text-center text-muted">Loading…</p>
  if (!session || recovery) return <Login recovery={recovery} />

  const Active = TABS.find((t) => t[0] === tab)![2]
  return (
    <ToastProvider>
      <div className="min-h-svh bg-navy-deep text-cream">
        <section className="relative overflow-hidden bg-cream text-navy-deep">
          <Stripes size="sm" />
          <Container className="relative flex flex-wrap items-center gap-3 py-3 pr-[150px] sm:pr-[190px]">
            <img src={asset('images/logo-full.png')} alt="GJ Lions Cricket Club logo" className="h-16 w-auto sm:h-20" />
            <span className="rounded-full bg-navy px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.15em] text-cream">Admin</span>
            <div className="ml-auto flex flex-wrap gap-x-5 gap-y-1 text-sm font-extrabold">
              <Link to="/" className="text-red-dark">View site ↗</Link>
              <button type="button" onClick={() => supabase.auth.signOut()} className="text-red-dark underline">Log out</button>
            </div>
          </Container>
        </section>
        <nav aria-label="Admin sections" className="sticky top-0 z-30 bg-navy shadow-lg">
          <Container className="flex gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none]">
            {TABS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-current={tab === k ? 'page' : undefined}
                onClick={() => setTab(k)}
                className={cn('min-h-11 shrink-0 rounded-full px-4 text-[15px] font-extrabold', tab === k ? 'bg-red text-white' : 'text-mist hover:text-cream')}
              >
                {label}
              </button>
            ))}
          </Container>
        </nav>
        <main>
          <Container className="py-8 sm:py-12">
            <Active onChange={() => clearCache()} />
          </Container>
        </main>
      </div>
    </ToastProvider>
  )
}
