import { useEffect, useState } from 'react'

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

// Chrome/Android fires this early, often before the footer mounts, so keep it from page load.
let saved: InstallEvent | null = null
const listeners = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    saved = e as InstallEvent
    listeners.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => {
    saved = null
    listeners.forEach((f) => f())
  })
}

const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** "Install app" in the footer: the browser's install prompt where there is one, steps on iPhone/iPad. */
export function InstallApp({ className }: { className?: string }) {
  const [, tick] = useState(0)
  const [help, setHelp] = useState(false)
  useEffect(() => {
    const f = () => tick((n) => n + 1)
    listeners.add(f)
    return () => { listeners.delete(f) }
  }, [])
  if (standalone() || (!saved && !isIOS())) return null
  const click = async () => {
    if (saved) {
      await saved.prompt()
      await saved.userChoice.catch(() => undefined)
      saved = null
      tick((n) => n + 1)
    } else setHelp((h) => !h)
  }
  return (
    <span className="relative">
      <button type="button" onClick={click} aria-expanded={saved ? undefined : help} className={className}>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
        Install app
      </button>
      {help && (
        <span role="status" className="absolute bottom-full left-0 mb-2 w-[260px] rounded-2xl bg-cream p-4 text-[14px] font-bold normal-case tracking-normal text-navy-deep shadow-xl">
          In Safari, tap <b>Share</b> <span aria-hidden="true">⎋</span> then <b>Add to Home Screen</b>. The lion icon opens the site like an app.
        </span>
      )}
    </span>
  )
}
