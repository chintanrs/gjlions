import { useEffect, useRef, useState } from 'react'
import type { Player } from '@/lib/data'
import { asset, initials, slugify } from '@/lib/utils'
import { CLAW_NAVY, CLAW_RED } from './claw-paths'

/** A shareable 1080×1350 season card (Instagram portrait size), drawn on a canvas in the browser. */

const W = 1080, H = 1350, SPLIT = 790
const C = { navy: '#132B45', deep: '#0B1626', navy2: '#1B3654', red: '#C8202F', redDark: '#A3192A', redSoft: '#F05A64', gold: '#DCA447', cream: '#F5F2E9', mist: '#C9D3DF', muted: '#9FB0C4' }
const DISPLAY = '"Saira Condensed", "Arial Narrow", sans-serif'
const BODY = 'Manrope, system-ui, sans-serif'

export interface CardExtras { season: string; potm: number; mvp: number | null; mvpRank: number | null; role: string }

function loadImage(src: string, cors = false) {
  return new Promise<HTMLImageElement | null>((res) => {
    const img = new Image()
    if (cors) img.crossOrigin = 'anonymous'
    img.onload = () => res(img)
    img.onerror = () => res(null)
    img.src = src
  })
}

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, px: number) {
  ctx.letterSpacing = `${px}px`
  ctx.fillText(text, x, y)
  ctx.letterSpacing = '0px'
}

/** Split the name into at most two lines and pick the biggest size that fits. */
function fitName(ctx: CanvasRenderingContext2D, name: string, maxW: number) {
  const words = name.toUpperCase().split(/\s+/)
  const options = words.length > 1 ? [[words.join(' ')], ...words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])] : [[words[0]]]
  let best = { lines: options[0], size: 40 }
  for (const lines of options) {
    for (let size = 150; size >= 40; size -= 4) {
      ctx.font = `900 ${size}px ${DISPLAY}`
      if (lines.every((l) => ctx.measureText(l).width <= maxW)) {
        // prefer one line unless two lines lets the name be much bigger
        const score = lines.length === 1 ? size * 1.25 : size
        const bestScore = best.lines.length === 1 ? best.size * 1.25 : best.size
        if (score > bestScore) best = { lines, size }
        break
      }
    }
  }
  return best
}

export async function drawCard(canvas: HTMLCanvasElement, p: Player, x: CardExtras) {
  await Promise.all([
    document.fonts.load(`900 100px "Saira Condensed"`),
    document.fonts.load(`800 30px Manrope`),
    document.fonts.load(`700 30px Manrope`),
  ]).catch(() => undefined)
  const [logo, photo] = await Promise.all([loadImage(asset('images/logo-full.png')), p.photo ? loadImage(p.photo, true) : Promise.resolve(null)])

  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const s = p.stats!

  // cream top, like the site's page headers, with the claw strokes on the right
  ctx.fillStyle = C.cream
  ctx.fillRect(0, 0, W, SPLIT)
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, SPLIT)
  ctx.clip()
  const k = SPLIT / 640
  ctx.translate(W - 548 * k, 0)
  ctx.scale(k, k)
  ctx.fillStyle = C.navy
  ctx.fill(new Path2D(CLAW_NAVY))
  ctx.fillStyle = C.red
  ctx.fill(new Path2D(CLAW_RED))
  ctx.restore()

  // logo + heading
  const M = 64
  if (logo) ctx.drawImage(logo, M, 52, (150 * logo.width) / logo.height, 150)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = C.redDark
  ctx.font = `800 26px ${BODY}`
  spaced(ctx, `${x.season.toUpperCase()} SEASON CARD`, M + 135, 112, 5)
  ctx.fillStyle = C.deep
  ctx.font = `800 34px ${BODY}`
  ctx.fillText('GJ Lions Cricket Club', M + 135, 158)

  // photo, or initials until a photo is uploaded
  const cx = M + 140, cy = 375, r = 140
  ctx.beginPath()
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2)
  ctx.fillStyle = C.navy
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.clip()
  if (photo) {
    const scale = Math.max((2 * r) / photo.width, (2 * r) / photo.height)
    const w = photo.width * scale, h = photo.height * scale
    ctx.drawImage(photo, cx - w / 2, cy - h / 2, w, h)
  } else {
    ctx.fillStyle = C.navy
    ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r)
    ctx.fillStyle = C.cream
    ctx.font = `900 150px ${DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(initials(p.name), cx, cy + 6)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }
  ctx.restore()
  if (p.shirt_number != null) {
    ctx.fillStyle = C.red
    ctx.beginPath()
    ctx.arc(cx + r * 0.72, cy + r * 0.72, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.font = `900 50px ${DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`#${p.shirt_number}`, cx + r * 0.72, cy + r * 0.72 + 3)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }

  // name + role
  const nm = fitName(ctx, p.name, 640)
  ctx.fillStyle = C.deep
  ctx.font = `900 ${nm.size}px ${DISPLAY}`
  const lh = nm.size * 0.9
  const roleY = SPLIT - 56
  const lastY = roleY - 46
  nm.lines.forEach((l, i) => ctx.fillText(l, M - 4, lastY - (nm.lines.length - 1 - i) * lh))
  ctx.fillStyle = C.redDark
  ctx.font = `800 30px ${BODY}`
  spaced(ctx, x.role.toUpperCase(), M, roleY, 4)

  // navy stats panel
  ctx.fillStyle = C.navy
  ctx.fillRect(0, SPLIT, W, H - SPLIT)
  ctx.fillStyle = C.red
  ctx.fillRect(0, SPLIT, W, 8)
  const bowled = s.bowling.balls > 0
  const cells: [string, string, boolean][] = [
    ['MATCHES', String(s.matches), false],
    ['RUNS', String(s.batting.runs), true],
    ['WICKETS', String(s.bowling.wickets), true],
    ['HIGHEST', `${s.batting.highest}${s.batting.highestNotOut ? '*' : ''}`, false],
    ['STRIKE RATE', s.batting.strikeRate != null ? s.batting.strikeRate.toFixed(1) : '—', false],
    bowled ? ['BEST BOWLING', s.bowling.best ?? '—', false] : ['SIXES', String(s.batting.sixes), false],
  ]
  const colW = (W - 2 * M) / 3
  cells.forEach(([label, value, hot], i) => {
    const col = i % 3, row = Math.floor(i / 3)
    const x0 = M + col * colW, y0 = SPLIT + 70 + row * 185
    ctx.fillStyle = C.muted
    ctx.font = `800 22px ${BODY}`
    spaced(ctx, label, x0, y0 + 24, 3)
    ctx.fillStyle = hot ? C.redSoft : C.cream
    ctx.font = `900 112px ${DISPLAY}`
    ctx.fillText(value, x0 - 3, y0 + 132)
  })
  // divider + awards line
  const by = H - 110
  ctx.fillStyle = C.navy2
  ctx.fillRect(M, by - 52, W - 2 * M, 2)
  ctx.font = `800 28px ${BODY}`
  let ax = M
  if (x.potm > 0) {
    ctx.fillStyle = C.gold
    const star = new Path2D('M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z')
    ctx.save()
    ctx.translate(ax, by - 30)
    ctx.scale(1.5, 1.5)
    ctx.fill(star)
    ctx.restore()
    ax += 46
    const t = `${x.potm}× PLAYER OF THE MATCH`
    spaced(ctx, t, ax, by, 2)
    ctx.letterSpacing = '2px'
    ax += ctx.measureText(t).width + 34
    ctx.letterSpacing = '0px'
  }
  if (x.mvp != null) {
    ctx.fillStyle = C.mist
    spaced(ctx, `${x.mvp.toLocaleString('en-CA')} MVP PTS${x.mvpRank === 1 ? ' · #1' : ''}`, ax, by, 2)
  }
  ctx.fillStyle = C.muted
  ctx.font = `700 26px ${BODY}`
  ctx.textAlign = 'right'
  ctx.fillText('gjlionscc.com', W - M, by + 58)
  ctx.textAlign = 'left'
  ctx.fillText('@gjlionscc', M, by + 58)
}

export function ShareCardButton({ player, extras }: { player: Player; extras: CardExtras }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-2 rounded-full bg-red px-5 font-extrabold text-white hover:bg-red-dark"
      >
        <ShareIcon /> Share card
      </button>
      {open && <ShareDialog player={player} extras={extras} onClose={() => setOpen(false)} />}
    </>
  )
}

function ShareDialog({ player, extras, onClose }: { player: Player; extras: CardExtras; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [msg, setMsg] = useState('')
  const file = `${slugify(player.name)}-gj-lions-${extras.season}.png`

  useEffect(() => {
    let live = true
    const c = canvas.current!
    drawCard(c, player, extras).then(() => {
      const done = (b: Blob | null) => {
        if (!live || !b) return
        setBlob(b)
        setUrl(URL.createObjectURL(b))
      }
      try {
        c.toBlob(done, 'image/png')
      } catch {
        // a photo without sharing permission taints the canvas: redraw with initials
        drawCard(c, { ...player, photo: null }, extras).then(() => c.toBlob(done, 'image/png'))
      }
    })
    return () => { live = false }
  }, [player, extras])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  useEffect(() => {
    closeBtn.current?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev }
  }, [onClose])

  const f = blob ? new File([blob], file, { type: 'image/png' }) : null
  const canShareFile = !!f && typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] })
  const share = async () => {
    if (!f) return
    try {
      await navigator.share({ files: [f], title: `${player.name} · GJ Lions`, text: `${player.name}'s ${extras.season} season · ${location.origin}/squad/${player.slug}` })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMsg('Sharing did not work here. Use Download instead.')
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`${player.name} season card`} className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/90 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="flex max-h-full w-full max-w-[440px] flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
        <canvas ref={canvas} className="hidden" />
        {url ? (
          <img src={url} alt={`${player.name}'s ${extras.season} season card`} className="max-h-[68svh] w-auto rounded-2xl shadow-2xl" />
        ) : (
          <div className="flex aspect-[4/5] max-h-[68svh] w-full items-center justify-center rounded-2xl bg-navy text-mist">Drawing the card…</div>
        )}
        <div className="flex w-full flex-wrap justify-center gap-2.5">
          {canShareFile && (
            <button type="button" onClick={share} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-red px-5 font-extrabold text-white hover:bg-red-dark">
              <ShareIcon /> Share
            </button>
          )}
          {url && (
            <a href={url} download={file} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-[1.5px] border-cream px-5 font-extrabold text-cream no-underline hover:bg-cream hover:text-navy-deep">
              Download
            </a>
          )}
          <button ref={closeBtn} type="button" onClick={onClose} className="min-h-12 rounded-full border-[1.5px] border-line-2 px-5 font-extrabold text-cream hover:border-cream">
            Close
          </button>
        </div>
        {msg && <p role="status" className="text-sm text-mist">{msg}</p>}
      </div>
    </div>
  )
}

function ShareIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  )
}
