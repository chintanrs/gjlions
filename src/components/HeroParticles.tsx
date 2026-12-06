import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

/**
 * Small gold, red and navy specks drifting through the empty part of the page header.
 * Two depth layers (tiny far ones, slightly bigger near ones), curling paths, a gentle twinkle,
 * some falling instead of rising. They move away from the finger/mouse and speed up a little on scroll.
 * Fades out behind the headline (CSS mask), pauses off screen, and is off for reduced motion.
 */
type P = { x: number; y: number; r: number; c: string; o: number; vy: number; amp: number; cf: number; cp: number; tf: number; tp: number; dx: number; dy: number; vx2: number; vy2: number }

const COLORS = ['#C98A2B', '#C98A2B', '#DCA447', '#DCA447', '#C8202F', '#132B45']
const tri = (a: number, b: number, c: number) => {
  const u = Math.random(), f = (c - a) / (b - a)
  return u < f ? a + Math.sqrt(u * (b - a) * (c - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - c))
}

export function HeroParticles() {
  const reduce = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (reduce) return
    const cv = canvas.current!
    const ctx = cv.getContext('2d')!
    let W = 0, H = 0, dpr = 1
    let ps: P[] = []
    const make = (fresh: boolean): P => {
      const far = Math.random() < 0.6
      const dur = far ? 20 + Math.random() * 10 : 13 + Math.random() * 7
      const fall = Math.random() < 0.15
      const color = far ? COLORS[Math.floor(Math.random() * COLORS.length)] : COLORS[Math.floor(Math.random() * 5)]
      return {
        x: W * tri(0.08, 1, 0.82),
        y: fresh ? Math.random() * H : fall ? -10 : H + 10,
        r: far ? 1.1 + Math.random() * 0.7 : 2.2 + Math.random() * 1.5,
        c: color,
        o: far ? 0.65 + Math.random() * 0.3 : 0.8 + Math.random() * 0.2,
        vy: ((H + 80) / dur) * (fall ? 1 : -1),
        amp: (W < 640 ? 8 : 12) + Math.random() * (W < 640 ? 18 : 26),
        cf: 4 + Math.random() * 5,
        cp: Math.random() * Math.PI * 2,
        tf: 1.6 + Math.random() * 1.8,
        tp: Math.random() * Math.PI * 2,
        dx: 0, dy: 0, vx2: 0, vy2: 0,
      }
    }
    const resize = () => {
      const box = cv.parentElement!.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      W = box.width; H = box.height
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      cv.style.width = W + 'px'; cv.style.height = H + 'px'
      const n = Math.round((W * H) / (W < 640 ? 5400 : 13500))
      ps = Array.from({ length: Math.min(90, n) }, () => make(true))
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(cv.parentElement!)

    // finger / mouse pushes specks away
    let mx = -9999, my = -9999
    const onMove = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect()
      mx = e.clientX - b.left; my = e.clientY - b.top
    }
    const onLeave = () => { mx = my = -9999 }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    // scrolling stirs them up a little
    let boost = 0, lastY = window.scrollY
    const onScroll = () => {
      boost = Math.min(3, boost + Math.abs(window.scrollY - lastY) / 25)
      lastY = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    let visible = true, raf = 0, last = performance.now(), t = 0
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
    })
    io.observe(cv)

    function frame(now: number) {
      raf = 0
      if (!visible || document.hidden) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now; t += dt
      boost *= Math.pow(0.15, dt)
      const speed = 1 + boost
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      for (let k = 0; k < ps.length; k++) {
        const p = ps[k]
        p.y += p.vy * dt * speed
        if (p.vy < 0 && p.y < -12) ps[k] = make(false)
        else if (p.vy > 0 && p.y > H + 12) ps[k] = make(false)
        const q = ps[k]
        const cx = q.x + q.amp * Math.sin((t * 2 * Math.PI) / q.cf + q.cp)
        const ddx = cx + q.dx - mx, ddy = q.y + q.dy - my, d = Math.hypot(ddx, ddy)
        if (d < 110 && d > 0.1) {
          const f = (1 - d / 110) * 900 * dt
          q.vx2 += (ddx / d) * f; q.vy2 += (ddy / d) * f
        }
        q.vx2 += -q.dx * 6 * dt; q.vy2 += -q.dy * 6 * dt
        q.vx2 *= Math.pow(0.04, dt); q.vy2 *= Math.pow(0.04, dt)
        q.dx += q.vx2 * dt; q.dy += q.vy2 * dt
        const a = q.o * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / q.tf + q.tp)))
        ctx.globalAlpha = a
        ctx.fillStyle = q.c
        ctx.beginPath()
        ctx.arc(cx + q.dx, q.y + q.dy, q.r, 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }
    const onVis = () => { if (!document.hidden && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    document.addEventListener('visibilitychange', onVis)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [reduce])

  if (reduce) return null
  return <canvas ref={canvas} aria-hidden="true" className="hero-particles pointer-events-none absolute inset-0" />
}
