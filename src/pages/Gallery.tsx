import { useEffect, useState } from 'react'
import { PageHero, Top } from '@/components/Layout'
import { Container, Loading, Pill, Reveal } from '@/components/ui'
import { MEDIA_BUCKET, fmtDate, publicUrl, useGallery, youtubeId, type GalleryItem } from '@/lib/data'

function Lightbox({ item, onClose }: { item: GalleryItem; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  const yt = item.youtube_url ? youtubeId(item.youtube_url) : null
  return (
    <div role="dialog" aria-modal="true" aria-label={item.caption ?? 'Photo'} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-navy text-2xl text-cream">✕</button>
      <div className="w-full max-w-[1100px]" onClick={(e) => e.stopPropagation()}>
        {item.kind === 'video' && yt ? (
          <div className="aspect-video w-full overflow-hidden rounded-xl">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title={item.caption ?? 'Video'} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        ) : (
          <img src={publicUrl(MEDIA_BUCKET, item.photo_path)!} alt={item.caption ?? ''} className="mx-auto max-h-[80svh] w-auto rounded-xl object-contain" />
        )}
        {(item.caption || item.taken_on) && (
          <p className="mt-3 text-center text-mist">{[item.caption, item.taken_on && fmtDate(item.taken_on, { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · ')}</p>
        )}
      </div>
    </div>
  )
}

export default function Gallery() {
  const { data, loading } = useGallery()
  const [show, setShow] = useState<'all' | 'photo' | 'video'>('all')
  const [open, setOpen] = useState<GalleryItem | null>(null)
  const items = (data ?? []).filter((g) => show === 'all' || g.kind === show)

  return (
    <>
      <Top>
        <PageHero eyebrow="Gallery" lines={['From the', 'field.']} />
      </Top>
      <main id="main">
        <Container className="pt-10 sm:pt-14">
          {loading ? (
            <Loading />
          ) : !data?.length ? (
            <section className="rounded-[20px] border-[1.5px] border-dashed border-line p-10 text-center">
              <p className="display text-[40px]">Photos coming soon</p>
              <p className="mt-2 text-mist">Match photos and videos from the 2026 season will be here shortly.</p>
            </section>
          ) : (
            <>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-muted">Tap a photo to see it full size.</p>
                <div role="group" aria-label="Show" className="flex gap-2">
                  {(['all', 'photo', 'video'] as const).map((k) => (
                    <Pill key={k} active={show === k} onClick={() => setShow(k)}>{k === 'all' ? 'All' : k === 'photo' ? 'Photos' : 'Videos'}</Pill>
                  ))}
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                {items.map((g, i) => {
                  const yt = g.youtube_url ? youtubeId(g.youtube_url) : null
                  const src = g.kind === 'video' ? (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null) : publicUrl(MEDIA_BUCKET, g.photo_path)
                  return (
                    <Reveal key={g.id} delay={(i % 3) * 0.05} className={i % 7 === 0 ? 'col-span-2' : ''}>
                      <figure className="m-0 overflow-hidden rounded-2xl bg-navy">
                        <button type="button" onClick={() => setOpen(g)} className="relative block aspect-[4/3] w-full overflow-hidden bg-navy-2" aria-label={`Open ${g.kind === 'video' ? 'video' : 'photo'}${g.caption ? `: ${g.caption}` : ''}`}>
                          {src && <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />}
                          {g.kind === 'video' && (
                            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red shadow-lg">
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
                              </span>
                            </span>
                          )}
                        </button>
                        {(g.caption || g.taken_on) && (
                          <figcaption className="px-3 py-2.5 text-[13px] text-mist sm:px-4 sm:text-sm">
                            {[g.caption, g.taken_on && fmtDate(g.taken_on, { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(' · ')}
                          </figcaption>
                        )}
                      </figure>
                    </Reveal>
                  )
                })}
              </div>
            </>
          )}
        </Container>
      </main>
      {open && <Lightbox item={open} onClose={() => setOpen(null)} />}
    </>
  )
}
