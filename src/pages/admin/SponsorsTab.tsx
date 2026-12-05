import { supabase } from '@/lib/supabase'
import { useEffect, useRef, useState } from 'react'
import { MEDIA_BUCKET, sponsorLogo, type Sponsor } from '@/lib/data'
import { cn } from '@/lib/utils'
import { ConfirmButton, SortableList, Toggle, btnRed, btnSmall, extFor, inp, shrinkImage, useToast } from './kit'

export default function SponsorsTab({ onChange }: { onChange: () => void }) {
  const toast = useToast()
  const [rows, setRows] = useState<Sponsor[] | null>(null)
  const [busy, setBusy] = useState(false)
  const addRef = useRef<HTMLInputElement>(null)
  const replaceRef = useRef<HTMLInputElement>(null)
  const replacing = useRef<Sponsor | null>(null)

  useEffect(() => {
    supabase.from('sponsors').select('*').order('sort_order').then(({ data, error }) => (error ? toast(error.message, true) : setRows(data as Sponsor[])))
  }, [toast])

  async function uploadLogo(f: File) {
    const blob = await shrinkImage(f, 800, 0.9)
    const path = `sponsors/${Date.now()}.${extFor(blob)}`
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: blob.type })
    if (error) throw error
    return path
  }

  async function add(f: File) {
    setBusy(true)
    try {
      const path = await uploadLogo(f)
      const order = Math.max(0, ...(rows ?? []).map((r) => r.sort_order)) + 1
      const { data, error } = await supabase.from('sponsors').insert({ logo_path: path, sort_order: order }).select().single()
      if (error) throw error
      setRows((r) => [...(r ?? []), data as Sponsor])
      toast('Sponsor added. Now type their name.')
      onChange()
    } catch (e) {
      toast((e as Error).message, true)
    }
    setBusy(false)
  }

  async function replace(f: File) {
    const s = replacing.current
    if (!s) return
    setBusy(true)
    try {
      const path = await uploadLogo(f)
      const { error } = await supabase.from('sponsors').update({ logo_path: path }).eq('id', s.id)
      if (error) throw error
      if (!s.logo_path.startsWith('assets/')) await supabase.storage.from(MEDIA_BUCKET).remove([s.logo_path])
      setRows((r) => r!.map((x) => (x.id === s.id ? { ...x, logo_path: path } : x)))
      toast('Logo replaced')
      onChange()
    } catch (e) {
      toast((e as Error).message, true)
    }
    setBusy(false)
  }

  async function update(s: Sponsor, patch: Partial<Sponsor>, msg = 'Saved') {
    setRows((r) => r!.map((x) => (x.id === s.id ? { ...x, ...patch } : x)))
    const { error } = await supabase.from('sponsors').update(patch).eq('id', s.id)
    if (error) toast(error.message, true)
    else { toast(msg); onChange() }
  }

  async function remove(s: Sponsor) {
    const { error } = await supabase.from('sponsors').delete().eq('id', s.id)
    if (error) return toast(error.message, true)
    if (!s.logo_path.startsWith('assets/')) await supabase.storage.from(MEDIA_BUCKET).remove([s.logo_path])
    setRows((r) => r!.filter((x) => x.id !== s.id))
    toast('Sponsor removed')
    onChange()
  }

  async function reorder(next: Sponsor[]) {
    setRows(next)
    const res = await Promise.all(next.map((s, i) => supabase.from('sponsors').update({ sort_order: i + 1 }).eq('id', s.id)))
    if (res.some((r) => r.error)) toast('Could not save the new order', true)
    else { toast('Order saved'); onChange() }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="display text-[56px] sm:text-[72px]">Sponsors</h1>
        <input ref={addRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) add(f) }} />
        <input ref={replaceRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) replace(f) }} />
        <button type="button" disabled={busy} onClick={() => addRef.current?.click()} className={btnRed}>{busy ? 'Uploading…' : '+ Add sponsor (pick logo)'}</button>
      </div>
      <p className="text-[13px] text-muted">Name and website save when you tap away. Drag ⋮⋮ to reorder. A PNG logo with a see-through background looks best.</p>
      {!rows ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          <SortableList items={rows} onReorder={reorder}>
            {(s, handle) => (
              <div className={cn('flex flex-wrap items-center gap-3 rounded-2xl bg-navy p-3 sm:flex-nowrap', !s.active && 'opacity-60')}>
                {handle}
                <span className="flex h-16 w-[120px] shrink-0 items-center justify-center rounded-[10px] bg-white p-1.5">
                  <img src={sponsorLogo(s.logo_path)} alt={`${s.name ?? 'Sponsor'} logo`} className="max-h-full max-w-full object-contain" />
                </span>
                <input defaultValue={s.name ?? ''} placeholder="Sponsor name" aria-label="Sponsor name" onBlur={(e) => e.target.value !== (s.name ?? '') && update(s, { name: e.target.value || null }, 'Name saved')} className={cn(inp, 'min-w-[160px] flex-1')} />
                <input defaultValue={s.website_url ?? ''} placeholder="Website (optional)" aria-label="Website" inputMode="url" onBlur={(e) => { const v = e.target.value.trim(); const url = v && !/^https?:\/\//.test(v) ? `https://${v}` : v; if (url !== (s.website_url ?? '')) { e.target.value = url; update(s, { website_url: url || null }, 'Website saved') } }} className={cn(inp, 'min-w-[180px] flex-1')} />
                <div className="flex items-center gap-2">
                  <Toggle on={s.active} onChange={(v) => update(s, { active: v }, v ? 'Shown on the site' : 'Hidden from the site')} label={`Show ${s.name ?? 'sponsor'} on the site`} />
                  <button type="button" disabled={busy} onClick={() => { replacing.current = s; replaceRef.current?.click() }} className={btnSmall}>Replace logo</button>
                  <ConfirmButton label="Remove" onConfirm={() => remove(s)} />
                </div>
              </div>
            )}
          </SortableList>
        </div>
      )}
    </div>
  )
}
