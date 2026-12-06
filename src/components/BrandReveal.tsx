import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { asset } from '@/lib/utils'

/**
 * First-visit brand reveal ("logo flies home"): the logo appears on the dark screen, then the dark
 * screen closes into a circle while the logo flies up into its place in the header.
 * Plays once per visit (per browser tab session), any tap/key/scroll skips it, and it never plays
 * for people who have reduced motion turned on.
 */
const KEY = 'gjl-reveal-seen'
const LOGO_RATIO = '800 / 1095'
const EASE = 'cubic-bezier(.7,0,.2,1)'

function shouldPlay() {
  try {
    if (sessionStorage.getItem(KEY)) return false
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: still play once for this page load */
  }
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function BrandReveal() {
  const [show, setShow] = useState(() => typeof window !== 'undefined' && shouldPlay())
  const overlay = useRef<HTMLDivElement>(null)
  const logo = useRef<HTMLImageElement>(null)
  const glow = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!show) return
    const ov = overlay.current!, lg = logo.current!, gl = glow.current!
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    let finished = false
    const anims: Animation[] = []
    const done = () => {
      if (finished) return
      finished = true
      document.documentElement.style.overflow = prevOverflow
      setShow(false)
    }
    const skip = () => {
      if (finished) return
      anims.forEach((a) => a.cancel())
      ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(done, done)
      lg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })
    }

    // where the logo lives in the header (fallback: top-left corner)
    const target = document.querySelector<HTMLElement>('[data-brand-logo]')?.getBoundingClientRect()
    const vw = window.innerWidth, vh = window.innerHeight
    const lr = lg.getBoundingClientRect()
    // the header image may not have loaded yet (width 0), so work its width out from its height
    const tx = target ? target.left + (target.height * 800) / 1095 / 2 : 48
    const ty = target ? target.top + target.height / 2 : 50
    const scale = target ? target.height / lr.height : 0.4
    const dx = tx - (lr.left + lr.width / 2)
    const dy = ty - (lr.top + lr.height / 2)
    const big = Math.hypot(Math.max(tx, vw - tx), Math.max(ty, vh - ty)) + 20

    anims.push(
      lg.animate(
        [
          { opacity: 0, transform: 'scale(.85)', offset: 0 },
          { opacity: 1, transform: 'none', offset: 0.24 },
          { opacity: 1, transform: 'none', offset: 0.42, easing: EASE },
          { opacity: 1, transform: `translate(${dx}px, ${dy}px) scale(${scale})`, offset: 0.88 },
          { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${scale})`, offset: 1 },
        ],
        { duration: 1200, fill: 'forwards' }
      ),
      gl.animate(
        [
          { opacity: 0, transform: 'scale(.6)', offset: 0 },
          { opacity: 0.55, transform: 'scale(1)', offset: 0.36 },
          { opacity: 0, transform: 'scale(1.2)', offset: 0.5 },
          { opacity: 0, transform: 'scale(1.2)', offset: 1 },
        ],
        { duration: 1200, fill: 'forwards' }
      ),
      ov.animate(
        [
          { clipPath: `circle(${big}px at ${tx}px ${ty}px)`, offset: 0 },
          { clipPath: `circle(${big}px at ${tx}px ${ty}px)`, offset: 0.42, easing: EASE },
          { clipPath: `circle(0px at ${tx}px ${ty}px)`, offset: 0.88 },
          { clipPath: `circle(0px at ${tx}px ${ty}px)`, offset: 1 },
        ],
        { duration: 1200, fill: 'forwards' }
      )
    )
    anims[0].finished.then(done, () => undefined)

    const opts = { passive: true } as const
    window.addEventListener('pointerdown', skip, opts)
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', skip, opts)
    window.addEventListener('touchmove', skip, opts)
    return () => {
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      document.documentElement.style.overflow = prevOverflow
    }
  }, [show])

  // safety net: never leave the overlay up
  useEffect(() => {
    if (!show) return
    const t = setTimeout(() => setShow(false), 2500)
    return () => clearTimeout(t)
  }, [show])

  if (!show) return null
  return (
    <div aria-hidden="true" className="pointer-events-auto fixed inset-0 z-[100]">
      <div ref={overlay} className="absolute inset-0 bg-navy-deep">
        <div
          ref={glow}
          className="absolute left-1/2 top-1/2 h-[min(88vw,440px)] w-[min(88vw,440px)] rounded-full opacity-0"
          style={{ margin: 'calc(min(88vw, 440px) / -2) 0 0 calc(min(88vw, 440px) / -2)', background: 'radial-gradient(circle, rgba(200,32,47,.4), transparent 65%)' }}
        />
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <img ref={logo} src={asset('images/logo-full.png')} alt="" className="w-[min(44vw,210px)] opacity-0" style={{ aspectRatio: LOGO_RATIO }} />
      </div>
    </div>
  )
}
