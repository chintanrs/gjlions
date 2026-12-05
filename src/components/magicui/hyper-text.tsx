// Magic UI — Hyper Text (MIT, magicui.design), adapted for GJ Lions:
// keeps the site font (no monospace), keeps the original letter case, plays once when it
// scrolls into view (hover/tap replay is off unless animateOnHover is set),
// reads as plain text to screen readers, and skips the scramble when reduced motion is on.
// Even with animateOnHover it never replays after the first time.
import { useEffect, useRef, useState } from "react"
import { useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

const DEFAULT_CHARACTER_SET = Object.freeze("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")) as readonly string[]
const getRandomInt = (max: number) => Math.floor(Math.random() * max)

type Tag = "span" | "div" | "h1" | "h2" | "h3" | "p"

interface HyperTextProps {
  children: string
  className?: string
  duration?: number
  delay?: number
  as?: Tag
  startOnView?: boolean
  animateOnHover?: boolean
  characterSet?: readonly string[]
  /** false = only scramble on hover / tap */
  autoStart?: boolean
}

export function HyperText({
  children,
  className,
  duration = 800,
  delay = 0,
  as: Component = "span",
  startOnView = true,
  animateOnHover = false,
  characterSet = DEFAULT_CHARACTER_SET,
  autoStart = true,
}: HyperTextProps) {
  const reduce = useReducedMotion()
  const [displayText, setDisplayText] = useState<string[]>(() => children.split(""))
  const [isAnimating, setIsAnimating] = useState(false)
  const iterationCount = useRef(0)
  const elementRef = useRef<HTMLElement | null>(null)
  const played = useRef(false)

  useEffect(() => { setDisplayText(children.split("")) }, [children])

  const trigger = () => {
    if (animateOnHover && !played.current && !isAnimating && !reduce) {
      iterationCount.current = 0
      setIsAnimating(true)
    }
  }

  useEffect(() => {
    if (reduce || !autoStart) return
    if (!startOnView) {
      const t = setTimeout(() => setIsAnimating(true), delay)
      return () => clearTimeout(t)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsAnimating(true), delay)
          observer.disconnect()
        }
      },
      { threshold: 0.1, rootMargin: "-10% 0px -10% 0px" }
    )
    if (elementRef.current) observer.observe(elementRef.current)
    return () => observer.disconnect()
  }, [delay, startOnView, reduce, autoStart])

  useEffect(() => {
    let frame: number | null = null
    if (isAnimating) {
      played.current = true
      const maxIterations = children.length
      const start = performance.now()
      const animate = (now: number) => {
        const progress = Math.min((now - start) / duration, 1)
        iterationCount.current = progress * maxIterations
        setDisplayText((cur) =>
          cur.map((letter, i) =>
            children[i] === " "
              ? " "
              : i <= iterationCount.current
                ? children[i]
                : characterSet[getRandomInt(characterSet.length)]
          )
        )
        if (progress < 1) frame = requestAnimationFrame(animate)
        else setIsAnimating(false)
      }
      frame = requestAnimationFrame(animate)
    }
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [children, duration, isAnimating, characterSet])

  const Tag = Component as "span"
  return (
    <Tag
      ref={elementRef as React.Ref<HTMLSpanElement>}
      className={cn("inline-block whitespace-nowrap", className)}
      onMouseEnter={trigger}
      onTouchStart={trigger}
      aria-label={children}
    >
      <span aria-hidden="true">
        {displayText.map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </span>
    </Tag>
  )
}
