import { useEffect, useState } from 'react'
import { PageHero, Top } from '@/components/Layout'
import { Container, ExternalIcon, InstagramIcon, Loading, Pill, Reveal, SectionTitle } from '@/components/ui'
import { INSTAGRAM_FEED_URL, INSTAGRAM_HANDLE, INSTAGRAM_URL, MEDIA_BUCKET, fmtDate, publicUrl, useGallery, youtubeId, type GalleryItem } from '@/lib/data'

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

interface IgPost { id: string; permalink: string; mediaType: string; mediaUrl?: string; thumbnailUrl?: string; prunedCaption?: string; caption?: string; timestamp?: string; sizes?: { medium?: { mediaUrl: string } } }

/** "Latest from Instagram": newest posts from a Behold JSON feed; a follow card when there's no feed (or it's paused). */
function InstagramSection() {
  const [posts, setPosts] = useState<IgPost[] | null>(null)
  useEffect(() => {
    if (!INSTAGRAM_FEED_URL) return setPosts([])
    fetch(INSTAGRAM_FEED_URL)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setPosts(Array.isArray(j) ? j : j.posts ?? []))
      .catch(() => setPosts([]))
  }, [])
  const follow = (
    <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-red px-6 font-extrabold text-white no-underline hover:bg-red-dark">
      <InstagramIcon size={20} /> Follow {INSTAGRAM_HANDLE}
    </a>
  )
  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionTitle>Latest from Instagram</SectionTitle>
        {posts && posts.length > 0 && follow}
      </div>
      {posts === null ? (
        <Loading />
      ) : posts.length === 0 ? (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-[20px] bg-navy p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <p className="text-[17px] text-mist">Match-day photos, results and club news, posted on Instagram.</p>
          {follow}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {posts.slice(0, 6).map((p, i) => {
            const src = p.sizes?.medium?.mediaUrl ?? (p.mediaType === 'VIDEO' ? p.thumbnailUrl : p.mediaUrl)
            const cap = p.prunedCaption ?? p.caption ?? ''
            return (
              <Reveal key={p.id} delay={(i % 3) * 0.05}>
                <a href={p.permalink} target="_blank" rel="noreferrer" className="group relative block aspect-square overflow-hidden rounded-2xl bg-navy-2" aria-label={`Open on Instagram${cap ? `: ${cap.slice(0, 80)}` : ''}`}>
                  {src && <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                  {p.mediaType === 'VIDEO' && (
                    <span aria-hidden="true" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-navy-deep/80">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-navy-deep/90 to-transparent p-3 pt-10 text-[13px] font-bold text-cream opacity-0 transition-opacity group-hover:opacity-100">
                    <InstagramIcon size={14} /> View on Instagram <ExternalIcon />
                  </span>
                </a>
              </Reveal>
            )
          })}
        </div>
      )}
    </section>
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
        <PageHero eyebrow="Gallery" lines={['From the']} morph={{ words: ['field.', 'pitch.', 'crease.', 'boundary.', 'dugout.', 'nets.', 'huddle.', 'stands.', 'celebrations.'] }} ratio={5.569} intro="Matchday moments, from the first ball to the celebrations." />
      </Top>
      <main id="main">
        <Container className="flex flex-col gap-16 pt-10 sm:pt-14">
          <InstagramSection />
          {loading ? (
            <Loading />
          ) : !data?.length ? (
            <section className="rounded-[20px] border-[1.5px] border-dashed border-line p-10 text-center">
              <p className="display text-[40px]">Photos coming soon</p>
              <p className="mt-2 text-mist">Match photos and videos will be here shortly.</p>
            </section>
          ) : (
            <section>
              <SectionTitle>From the club</SectionTitle>
              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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
            </section>
          )}
        </Container>
      </main>
      {open && <Lightbox item={open} onClose={() => setOpen(null)} />}
    </>
  )
}
