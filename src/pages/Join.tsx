import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PageHero, Top } from '@/components/Layout'
import { Container, Reveal } from '@/components/ui'
import { CLUB_EMAIL, WEB3FORMS_KEY } from '@/lib/data'

const input = 'w-full rounded-[10px] border-[1.5px] border-line bg-navy-deep px-4 py-3 text-cream placeholder:text-muted/70 focus:border-cream focus:outline-none'

function Field({ label, required, children, wide }: { label: string; required?: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-2 text-[13px] font-bold text-mist ${wide ? 'sm:col-span-2' : ''}`}>
      <span>
        {label} {required && <span className="text-red-soft" aria-hidden="true">*</span>}
      </span>
      {children}
    </label>
  )
}

export default function Join() {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const formRef = useRef<HTMLFormElement>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (fd.get('botcheck')) return
    const data = Object.fromEntries(fd.entries()) as Record<string, string>
    if (!WEB3FORMS_KEY) {
      // Not connected yet: open the visitor's email app with everything filled in.
      const body = Object.entries(data).filter(([k, v]) => v && k !== 'botcheck').map(([k, v]) => `${k}: ${v}`).join('\n')
      window.location.href = `mailto:${CLUB_EMAIL}?subject=${encodeURIComponent(`Joining GJ Lions: ${data.Name}`)}&body=${encodeURIComponent(body)}`
      setState('sent')
      return
    }
    setState('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: WEB3FORMS_KEY, subject: `New player: ${data.Name}`, from_name: 'GJ Lions website', replyto: data.Email, ...data }),
      })
      const j = await res.json()
      if (!j.success) throw new Error(j.message)
      setState('sent')
      formRef.current?.reset()
    } catch {
      setState('error')
    }
  }

  return (
    <>
      <Top>
        <PageHero eyebrow="Join us" lines={['Join the']} morph={{ words: ['pride.', 'lions.', 'team.', 'family.', 'squad.', 'club.', 'journey.', 'battle.', 'roar.'] }} ratio={3.501} intro="New to the club or a seasoned player, there’s a place for you here." />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          <div className="max-w-[860px]">
            <Reveal>
              <section className="flex flex-col gap-5 rounded-[20px] bg-navy p-7 sm:p-10">
                <h2 className="display text-[48px] sm:text-[56px]">Play for us</h2>
                <p className="text-[17px] leading-relaxed text-mist">
                  We're a young club that played its first full season in 2026. We're building the squad for the new season. Batters, bowlers, keepers, all-rounders: every level is welcome.
                </p>
                {!open && state !== 'sent' && (
                  <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="join-form" className="mt-1 min-h-14 self-start rounded-full bg-red px-12 text-lg font-extrabold text-white hover:bg-red-dark">
                    Join
                  </button>
                )}
              </section>
            </Reveal>

            <AnimatePresence>
              {open && state !== 'sent' && (
                <motion.form
                  id="join-form"
                  ref={formRef}
                  onSubmit={submit}
                  initial={{ opacity: 0, y: 16, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35 }}
                  className="mt-5 overflow-hidden rounded-[20px] border-[1.5px] border-red bg-navy"
                >
                  <div className="flex flex-col gap-5 p-6 sm:p-10">
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="display text-[36px] sm:text-[40px]">Join GJ Lions</h2>
                      <button type="button" onClick={() => setOpen(false)} className="min-h-11 text-sm font-extrabold text-red-soft">Close ✕</button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Full name" required><input name="Name" required autoComplete="name" className={input} placeholder="Your name" /></Field>
                      <Field label="Email" required><input name="Email" type="email" required autoComplete="email" className={input} placeholder="you@example.com" /></Field>
                      <Field label="Phone" required><input name="Phone" type="tel" required autoComplete="tel" className={input} placeholder="(000) 000-0000" /></Field>
                      <Field label="Role" required>
                        <select name="Role" required defaultValue="" className={input}>
                          <option value="" disabled>Choose…</option>
                          <option>Batter</option><option>Bowler</option><option>All-rounder</option><option>Wicket-keeper</option>
                        </select>
                      </Field>
                      <Field label="Batting style">
                        <select name="Batting style" defaultValue="" className={input}>
                          <option value="">Choose…</option><option>Right-handed</option><option>Left-handed</option>
                        </select>
                      </Field>
                      <Field label="Bowling style">
                        <select name="Bowling style" defaultValue="" className={input}>
                          <option value="">Choose…</option>
                          <option>Right-arm fast / medium</option><option>Right-arm spin</option><option>Left-arm fast / medium</option><option>Left-arm spin</option><option>Don't bowl</option>
                        </select>
                      </Field>
                      <Field label="CricHeroes profile link (optional)" wide><input name="CricHeroes" type="url" inputMode="url" className={input} placeholder="https://cricheroes.com/player-profile/…" /></Field>
                      <Field label="Tell us about your cricket" wide>
                        <textarea name="About" rows={4} className={`${input} resize-y leading-relaxed`} placeholder="Where you've played, how long, what you're looking for" />
                      </Field>
                      <input type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-3 border-t border-navy-2 pt-5 sm:flex-row sm:items-center">
                      <button type="submit" disabled={state === 'sending'} className="min-h-14 rounded-full bg-red px-10 font-extrabold text-white hover:bg-red-dark disabled:opacity-60">
                        {state === 'sending' ? 'Sending…' : 'Submit'}
                      </button>
                      <span className="text-sm text-muted">Goes straight to the club's inbox. We'll reply by email.</span>
                    </div>
                    {state === 'error' && (
                      <p role="alert" className="rounded-xl bg-red/15 p-4 text-cream">
                        Sorry, that didn't send. Please try again, or email us at <a href={`mailto:${CLUB_EMAIL}`} className="font-extrabold">{CLUB_EMAIL}</a>.
                      </p>
                    )}
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {state === 'sent' && (
              <motion.div role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex items-center gap-4 rounded-2xl bg-cream p-5 text-navy-deep sm:p-6">
                <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#C8202F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M7.5 12.5l3 3 6-6.5" />
                </svg>
                <p className="text-base">
                  <b>Thanks, we've got it.</b> Someone from the club will email you soon.
                </p>
              </motion.div>
            )}
          </div>
        </Container>
      </main>
    </>
  )
}
