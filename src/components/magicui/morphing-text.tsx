import { useEffect, useId, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Morphing text (after Magic UI's MorphingText): words melt into one another. Each word blurs out while
 * the next blurs in, and an SVG threshold filter turns the overlap into the gooey "morph".
 * Starts on the first word, pauses when off screen or in a background tab, and stays on the first word
 * for people who prefer reduced motion. The box is as wide as the longest word, so nothing around it moves.
 */
export function MorphingText({ words, hold = 2600, morph = 900, delay = 1400, className }: { words: string[]; hold?: number; morph?: number; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const fid = 'morph' + useId().replace(/[^a-zA-Z0-9]/g, '')

  useEffect(() => {
    if (reduce || words.length < 2 || !ref.current) return
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(ref.current)
    let timer = 0
    const tick = () => {
      if (visible && !document.hidden) setI((x) => (x + 1) % words.length)
      timer = window.setTimeout(tick, hold + morph)
    }
    timer = window.setTimeout(tick, delay + hold)
    return () => { clearTimeout(timer); io.disconnect() }
  }, [reduce, words.length, hold, morph, delay])

  if (reduce || words.length < 2) return <span className={className}>{words[0]}</span>
  return (
    <>
      <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
        <defs>
          <filter id={fid}>
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" />
          </filter>
        </defs>
      </svg>
      <span ref={ref} aria-hidden="true" className={cn('inline-grid align-top', className)} style={{ filter: `url(#${fid}) blur(0.4px)` }}>
        {words.map((w, k) => (
          <span
            key={w}
            className="col-start-1 row-start-1 whitespace-nowrap"
            style={{
              opacity: k === i ? 1 : 0,
              filter: k === i ? 'blur(0px)' : 'blur(12px)',
              transition: `opacity ${morph}ms ease-in-out, filter ${morph}ms ease-in-out`,
            }}
          >
            {w}
          </span>
        ))}
      </span>
    </>
  )
}
