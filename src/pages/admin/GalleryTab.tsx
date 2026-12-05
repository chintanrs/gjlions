import { supabase } from '@/lib/supabase'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MEDIA_BUCKET, publicUrl, youtubeId, type GalleryItem } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Card, ConfirmButton, Field, SortableList, btnLine, btnRed, btnSmall, extFor, inp, shrinkImage, useToast } from './kit'

export default function GalleryTab({ onChange }: { onChange: () => void }) {
  const toast = useToast()
  const [items, setItems] = useState<GalleryItem[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [drag, setDrag] = useState(false)
  const [yt, setYt] = useState('')
  const [ytCap, setYtCap] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [usage, setUsage] = useState<number | null>(null)

  const refreshUsage = () =>
    supabase.storage.from(MEDIA_BUCKET).list('gallery', { limit: 1000 }).then(({ data }) => setUsage((data ?? []).reduce((a, f) => a + ((f.metadata as { size?: number } | null)?.size ?? 0), 0)))

  useEffect(() => {
    supabase.from('gallery_items').select('*').order('sort_order').then(({ data, error }) => (error ? toast(error.message, true) : setItems(data as GalleryItem[])))
    refreshUsage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const nextOrder = () => (items?.length ? Math.min(...items.map((i) => i.sort_order)) - 1 : 0)

  async function uploadFiles(files: FileList | File[]) {
    const list = [...files].filter((f) => f.type.startsWith('image/'))
    if (!list.length) return
    let n = 0
    for (const f of list) {
      n++
      setBusy(`Uploading ${n} of ${list.length}…`)
      try {
        const blob = await shrinkImage(f, 1800, 0.84)
        const path = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extFor(blob)}`
        const up = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: blob.type })
        if (up.error) throw up.error
        const taken = f.lastModified ? new Date(f.lastModified).toISOString().slice(0, 10) : null
        const { data, error } = await supabase.from('gallery_items').insert({ kind: 'photo', photo_path: path, taken_on: taken, sort_order: nextOrder() - n }).select().single()
        if (error) throw error
        setItems((it) => [data as GalleryItem, ...(it ?? [])])
      } catch (e) {
        toast(`${f.name}: ${(e as Error).message}`, true)
      }
    }
    setBusy(null)
    toast(list.length > 1 ? `${list.length} photos added` : 'Photo added')
    refreshUsage()
    onChange()
  }

  async function addVideo(e: FormEvent) {
    e.preventDefault()
    if (!youtubeId(yt)) return toast("That doesn't look like a YouTube link", true)
    const { data, error } = await supabase.from('gallery_items').insert({ kind: 'video', youtube_url: yt.trim(), caption: ytCap || null, sort_order: nextOrder() }).select().single()
    if (error) return toast(error.message, true)
    setItems((it) => [data as GalleryItem, ...(it ?? [])])
    setYt('')
    setYtCap('')
    toast('Video added')
    onChange()
  }

  async function update(g: GalleryItem, patch: Partial<GalleryItem>, msg?: string) {
    setItems((it) => it!.map((x) => (x.id === g.id ? { ...x, ...patch } : x)))
    const { error } = await supabase.from('gallery_items').update(patch).eq('id', g.id)
    if (error) toast(error.message, true)
    else { if (msg) toast(msg); onChange() }
  }

  async function remove(g: GalleryItem) {
    const { error } = await supabase.from('gallery_items').delete().eq('id', g.id)
    if (error) return toast(error.message, true)
    if (g.photo_path) await supabase.storage.from(MEDIA_BUCKET).remove([g.photo_path])
    setItems((it) => it!.filter((x) => x.id !== g.id))
    toast('Deleted')
    refreshUsage()
    onChange()
  }

  async function reorder(next: GalleryItem[]) {
    setItems(next)
    const res = await Promise.all(next.map((g, i) => supabase.from('gallery_items').update({ sort_order: i + 1 }).eq('id', g.id)))
    if (res.some((r) => r.error)) toast('Could not save the new order', true)
    else { toast('Order saved'); onChange() }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="display text-[56px] sm:text-[72px]">Gallery</h1>
        {usage != null && <p className="text-sm text-muted">Photo storage used: {(usage / 1048576).toFixed(1)} MB of 1 GB</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); uploadFiles(e.dataTransfer.files) }}
          className={cn('flex flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed p-7 text-center', drag ? 'border-cream bg-navy-2' : 'border-line-2')}
        >
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
          <p className="text-[17px] font-extrabold">Add match photos</p>
          <p className="text-[13px] text-muted">Pick several at once from your phone, or drop them here. Shrunk before upload.</p>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
          <button type="button" disabled={!!busy} onClick={() => fileRef.current?.click()} className={btnRed}>{busy ?? 'Choose photos'}</button>
        </div>
        <Card className="bg-navy">
          <form onSubmit={addVideo} className="flex flex-col gap-3.5">
            <p className="text-[17px] font-extrabold">Add a video</p>
            <Field label="YouTube link"><input value={yt} onChange={(e) => setYt(e.target.value)} className={inp} inputMode="url" placeholder="https://youtube.com/watch?v=…" /></Field>
            <Field label="Caption (optional)"><input value={ytCap} onChange={(e) => setYtCap(e.target.value)} className={inp} placeholder="e.g. Final over vs APEX PREDATORS" /></Field>
            <button type="submit" className={cn(btnLine, 'self-start')}>Add video</button>
          </form>
        </Card>
      </div>

      {!items ? (
        <p className="text-muted">Loading…</p>
      ) : !items.length ? (
        <p className="rounded-[20px] border-[1.5px] border-dashed border-line p-8 text-center text-muted">No photos or videos yet. The public Gallery shows "Photos coming soon" until you add some.</p>
      ) : (
        <>
          <p className="text-[13px] text-muted">Drag ⋮⋮ to reorder. Captions save when you tap away. Hidden items stay saved but don't show on the site.</p>
          <div className="grid grid-cols-1 gap-3.5 min-[520px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <SortableList items={items} onReorder={reorder} grid>
              {(g, handle) => {
                const id = g.youtube_url ? youtubeId(g.youtube_url) : null
                const src = g.kind === 'video' ? (id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null) : publicUrl(MEDIA_BUCKET, g.photo_path)
                return (
                  <div className={cn('flex h-full flex-col overflow-hidden rounded-2xl bg-navy', !g.active && 'opacity-55')}>
                    <div className="relative aspect-[4/3] bg-navy-2">
                      {src && <img src={src} alt={g.caption ?? ''} loading="lazy" className="h-full w-full object-cover" />}
                      {g.kind === 'video' && <span className="eyebrow absolute left-2 top-2 rounded-md bg-red px-2 py-1 text-[10px] text-white">Video</span>}
                      <div className="absolute right-1 top-1 rounded-lg bg-navy-deep/80">{handle}</div>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-3">
                      <input defaultValue={g.caption ?? ''} aria-label="Caption" placeholder="Add a caption" onBlur={(e) => e.target.value !== (g.caption ?? '') && update(g, { caption: e.target.value || null }, 'Caption saved')} className={cn(inp, 'py-2 text-[15px]')} />
                      <input type="date" defaultValue={g.taken_on ?? ''} aria-label="Date" onBlur={(e) => e.target.value !== (g.taken_on ?? '') && update(g, { taken_on: e.target.value || null }, 'Date saved')} className={cn(inp, 'py-2 text-[15px]')} />
                      <div className="mt-auto flex items-center gap-1.5">
                        <button type="button" onClick={() => update(g, { active: !g.active }, g.active ? 'Hidden from the site' : 'Shown on the site')} className={btnSmall}>{g.active ? 'Hide' : 'Show'}</button>
                        <ConfirmButton label="Delete" onConfirm={() => remove(g)} className="ml-auto" />
                      </div>
                    </div>
                  </div>
                )
              }}
            </SortableList>
          </div>
        </>
      )}
    </div>
  )
}
