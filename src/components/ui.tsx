import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { TextAnimate } from '@/components/magicui/text-animate'
import { cn, initials } from '@/lib/utils'

/** Big page headline: each line comes in word by word (Magic UI Text Animate, blur-in-up). */
export function Headline({ lines, as = 'h1', className, delay = 0 }: { lines: string[]; as?: 'h1' | 'h2'; className?: string; delay?: number }) {
  const Tag = as
  const reduce = useReducedMotion()
  if (reduce)
    return (
      <Tag className={cn('display', className)}>
        {lines.map((l, i) => <span key={i} className="block">{l}</span>)}
      </Tag>
    )
  return (
    <Tag className={cn('display', className)} aria-label={lines.join(' ')}>
      {lines.map((l, i) => (
        <TextAnimate key={l + i} as="span" by="word" animation="blurInUp" once accessible={false} delay={delay + i * 0.18} duration={0.5} className="block">
          {l}
        </TextAnimate>
      ))}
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

/** The three skewed kit stripes from the H2 design */
export function Stripes({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  if (size === 'sm')
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[180px]">
        <div className="stripe bg-red right-[110px] w-[30px]" />
        <div className="stripe bg-navy right-[45px] w-[55px]" />
        <div className="stripe bg-red right-[-15px] w-[24px]" />
      </div>
    )
  return (
    <div aria-hidden="true" className="hero-stripes pointer-events-none absolute inset-y-0 right-0 w-[26vw] sm:w-[340px]">
      <div className="stripe bg-red right-[62%] w-[14%] sm:right-[120px] sm:w-[70px]" />
      <div className="stripe bg-navy right-[18%] w-[30%] sm:right-[30px] sm:w-[120px]" />
      <div className="stripe bg-red right-[-6%] w-[12%] sm:right-[-70px] sm:w-[50px]" />
    </div>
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
