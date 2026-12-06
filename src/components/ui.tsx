import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { TextAnimate } from '@/components/magicui/text-animate'
import { MorphingText } from '@/components/magicui/morphing-text'
import { cn, initials } from '@/lib/utils'
import { CLAW_NAVY, CLAW_RED, CLAW_VIEWBOX } from './claw-paths'

export interface Morph { prefix?: string; words: string[] }

/**
 * Headline sizes that always fit: `ratio` is how wide the widest line is per pixel of font size
 * (measured in Saira Condensed), so the font shrinks on narrow screens instead of overflowing.
 */
export function fitSize(ratio: number, max: [number, number, number]) {
  return {
    className: 'text-[length:var(--h0)] sm:text-[length:var(--h1)] lg:text-[length:var(--h2)]',
    style: {
      '--h0': `min(${max[0]}px, calc((100vw - 40px) / ${ratio}))`,
      '--h1': `min(${max[1]}px, calc((78vw - 60px) / ${ratio}))`,
      '--h2': `min(${max[2]}px, calc((70vw - 140px) / ${ratio}))`,
    } as React.CSSProperties,
  }
}

/** Big page headline: each line comes in word by word (Magic UI Text Animate, blur-in-up).
 *  With `morph`, the last line's last word keeps morphing through `morph.words` (Magic UI Morphing Text). */
export function Headline({ lines, as = 'h1', className, style, delay = 0, morph }: { lines: string[]; as?: 'h1' | 'h2'; className?: string; style?: React.CSSProperties; delay?: number; morph?: Morph }) {
  const Tag = as
  const reduce = useReducedMotion()
  const morphLine = morph ? `${morph.prefix ? morph.prefix + ' ' : ''}${morph.words[0]}` : null
  const label = [...lines, ...(morphLine ? [morphLine] : [])].join(' ')
  const last = morph && (
    <span className="block whitespace-nowrap">
      {morph.prefix ? morph.prefix + ' ' : ''}
      <MorphingText words={morph.words} delay={1400 + delay * 1000} />
    </span>
  )
  if (reduce)
    return (
      <Tag className={cn('display', className)} style={style} aria-label={label}>
        {lines.map((l, i) => <span key={i} className="block" aria-hidden="true">{l}</span>)}
        {morphLine && <span className="block" aria-hidden="true">{morphLine}</span>}
      </Tag>
    )
  return (
    <Tag className={cn('display', className)} style={style} aria-label={label}>
      {lines.map((l, i) => (
        <TextAnimate key={l + i} as="span" by="word" animation="blurInUp" once accessible={false} delay={delay + i * 0.18} duration={0.5} className="block">
          {l}
        </TextAnimate>
      ))}
      {last && (
        <motion.span
          className="block"
          aria-hidden="true"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delay + lines.length * 0.18, duration: 0.5, ease: 'easeOut' }}
        >
          {last}
        </motion.span>
      )}
    </Tag>
  )
}

/** Section heading: fades up as it scrolls in (Text Animate, by line). */
export function SectionTitle({ children, className, as = 'h2' }: { children: string; className?: string; as?: 'h2' | 'h3' }) {
  const reduce = useReducedMotion()
  const cls = cn('display text-[44px] sm:text-[56px] lg:text-[64px]', className)
  if (reduce) {
    const Tag = as
    return <Tag className={cls}>{children}</Tag>
  }
  return (
    <TextAnimate as={as} by="text" animation="slideUp" once duration={0.45} className={cls}>
      {children}
    </TextAnimate>
  )
}

/** Fade-and-rise wrapper for cards and blocks */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.45, delay, ease: 'easeOut' }}>
      {children}
    </motion.div>
  )
}

/** Initials badge, or the uploaded photo */
export function Avatar({ name, photo, className, textClass }: { name: string; photo?: string | null; className?: string; textClass?: string }) {
  const [broken, setBroken] = useState(false)
  if (photo && !broken)
    return <img src={photo} alt="" onError={() => setBroken(true)} className={cn('object-cover', className)} loading="lazy" />
  return (
    <span aria-hidden="true" className={cn('flex items-center justify-center bg-cream text-navy display leading-none', className, textClass)}>
      {initials(name)}
    </span>
  )
}

/** Claw strokes on the right edge of every page header (replaced the three straight kit stripes). */
export function Stripes({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={CLAW_VIEWBOX}
      preserveAspectRatio="xMaxYMax meet"
      className={cn(
        'pointer-events-none absolute bottom-0 right-0 h-full w-auto',
        size === 'sm' ? 'max-w-[170px]' : 'max-w-[58%] sm:max-w-[48%]'
      )}
    >
      <path d={CLAW_NAVY} fill="#132B45" />
      <path d={CLAW_RED} fill="#C8202F" />
    </svg>
  )
}

export const Container = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12', className)}>{children}</div>
)

export function Pill({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'min-h-11 rounded-full border-[1.5px] px-4 text-sm font-extrabold transition-colors',
        active ? 'border-cream bg-cream text-navy-deep' : 'border-line-2 text-cream hover:border-cream'
      )}
    >
      {children}
    </button>
  )
}

export const Loading = ({ label = 'Loading…' }: { label?: string }) => (
  <p role="status" className="py-16 text-center text-muted">{label}</p>
)

export function ExternalIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="inline-block align-[-1px]">
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  )
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/** Instagram glyph (outline), used for links to the club's Instagram */
export function InstagramIcon({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}
