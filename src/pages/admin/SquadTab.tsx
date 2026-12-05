import { supabase } from '@/lib/supabase'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { PHOTO_BUCKET, loadStats, publicUrl, type PlayerRow, type StatPlayer } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui'
import { Card, ConfirmButton, Field, SortableList, Toggle, btnLine, btnRed, btnSmall, extFor, inp, shrinkImage, useToast } from './kit'

const ROLES = ['Batsman', 'Bowler', 'Allrounder', 'Wicket-keeper batsman']
const BAT = ['Right Handed Bat', 'Left Handed Bat']
const BOWL = ['Right Arm Fast', 'Right Arm Fast-Medium', 'Right Arm Medium', 'Right Arm Offbreak', 'Right Arm Legbreak', 'Left Arm Fast', 'Left Arm Fast-Medium', 'Left Arm Medium', 'Left Arm Orthodox', 'Left Arm Chinaman', "Doesn't bowl"]

type Draft = Omit<PlayerRow, 'id' | 'sort_order'> & { id?: string; sort_order?: number; cricheroes_link: string }

const blank = (): Draft => ({
  cricheroes_id: null, cricheroes_link: '', name: '', role: null, batting_style: null, bowling_style: null, bio: null,
  shirt_number: null, is_captain: false, is_vice_captain: false, is_keeper: false, photo_path: null, active: true,
})
const idFromLink = (s: string) => {
  const m = s.match(/player-profile\/(\d+)/) || s.match(/^\s*(\d{3,})\s*$/)
  return m ? Number(m[1]) : null
}

function Select({ value, options, onChange }: { value: string | null; options: string[]; onChange: (v: string | null) => void }) {
  const opts = value && !options.includes(value) ? [value, ...options] : options
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} className={inp}>
      <option value="">Not set</option>
      {opts.map((o) => <option key={o}>{o}</option>)}
    </select>
  )
}

function Editor({ draft, statNames, onClose, onSaved, onDeleted }: { draft: Draft; statNames: Map<number, StatPlayer>; onClose: () => void; onSaved: (r: PlayerRow) => void; onDeleted: (id: string) => void }) {
  const toast = useToast()
  const [d, setD] = useState<Draft>(draft)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  useEffect(() => { setD(draft) }, [draft])
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const linked = d.cricheroes_id ? statNames.get(d.cricheroes_id) : undefined

  async function save(e?: FormEvent) {
    e?.preventDefault()
    if (!d.name.trim()) return toast('Add a name first', true)
    setBusy(true)
    const { cricheroes_link: _l, id, ...row } = d
    void _l
    const payload = { ...row, name: row.name.trim() }
    const q = id ? supabase.from('players').update(payload).eq('id', id).select().single() : supabase.from('players').insert({ ...payload, sort_order: 999 }).select().single()
    const { data, error } = await q
    setBusy(false)
    if (error) return toast(error.message.includes('duplicate') ? 'Another player already has that CricHeroes link' : error.message, true)
    toast(id ? 'Saved' : 'Player added')
    onSaved(data as PlayerRow)
  }

  async function upload(f: File) {
    if (!d.id) return toast('Save the player first, then add a photo', true)
    setBusy(true)
    try {
      const blob = await shrinkImage(f, 900)
      const path = `${d.id}-${Date.now()}.${extFor(blob)}`
      const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type, upsert: true })
      if (up.error) throw up.error
      const { data, error } = await supabase.from('players').update({ photo_path: path }).eq('id', d.id).select().single()
      if (error) throw error
      if (d.photo_path) await supabase.storage.from(PHOTO_BUCKET).remove([d.photo_path])
      set('photo_path', path)
      onSaved(data as PlayerRow)
      toast('Photo updated')
    } catch (err) {
      toast((err as Error).message || 'Upload failed', true)
    }
    setBusy(false)
  }

  async function removePhoto() {
    if (!d.id || !d.photo_path) return
    setBusy(true)
    const { data, error } = await supabase.from('players').update({ photo_path: null }).eq('id', d.id).select().single()
    if (!error) await supabase.storage.from(PHOTO_BUCKET).remove([d.photo_path])
    setBusy(false)
    if (error) return toast(error.message, true)
    set('photo_path', null)
    onSaved(data as PlayerRow)
    toast('Photo removed')
  }

  async function del() {
    if (!d.id) return
    setBusy(true)
    const { error } = await supabase.from('players').delete().eq('id', d.id)
    if (!error && d.photo_path) await supabase.storage.from(PHOTO_BUCKET).remove([d.photo_path])
    setBusy(false)
    if (error) return toast(error.message, true)
    toast('Player deleted')
    onDeleted(d.id)
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="display text-[34px]">{d.id ? 'Edit player' : 'Add player'}</h2>
        <button type="button" onClick={onClose} className="min-h-11 text-sm font-extrabold text-red-soft">Close ✕</button>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <div className="relative h-[140px] w-[120px] overflow-hidden rounded-2xl">
          <Avatar name={d.name || '?'} photo={publicUrl(PHOTO_BUCKET, d.photo_path)} className="h-full w-full" textClass="text-[52px]" />
        </div>
        <div className="flex min-w-[180px] flex-1 flex-col gap-2.5">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !d.id} onClick={() => fileRef.current?.click()} className={btnRed}>{d.photo_path ? 'Change photo' : 'Upload photo'}</button>
            {d.photo_path && <button type="button" disabled={busy} onClick={removePhoto} className={btnLine}>Remove</button>}
          </div>
          <p className="text-[13px] leading-relaxed text-muted">{d.id ? 'Shrunk automatically before upload. The initials show until a photo is added.' : 'Save the new player first, then add a photo.'}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Name"><input value={d.name} onChange={(e) => set('name', e.target.value)} required className={inp} /></Field>
        <Field label="Shirt number"><input type="number" inputMode="numeric" min={0} max={999} value={d.shirt_number ?? ''} onChange={(e) => set('shirt_number', e.target.value === '' ? null : Number(e.target.value))} className={inp} placeholder="e.g. 18" /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Role"><Select value={d.role} options={ROLES} onChange={(v) => set('role', v)} /></Field>
        <Field label="Batting style"><Select value={d.batting_style} options={BAT} onChange={(v) => set('batting_style', v)} /></Field>
        <Field label="Bowling style"><Select value={d.bowling_style} options={BOWL} onChange={(v) => set('bowling_style', v)} /></Field>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 text-[13px] font-bold text-mist">Badges</legend>
        <div className="flex flex-wrap gap-2.5">
          {(
            [
              ['is_captain', 'Captain'],
              ['is_vice_captain', 'Vice-captain'],
              ['is_keeper', 'Wicket-keeper'],
            ] as const
          ).map(([k, l]) => (
            <label key={k} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[10px] border-[1.5px] border-line bg-navy-deep px-3.5 font-bold">
              <input type="checkbox" checked={d[k]} onChange={(e) => set(k, e.target.checked)} className="h-[18px] w-[18px] accent-red" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <Field
        label="CricHeroes profile link"
        hint={d.cricheroes_id ? (linked ? `Linked to CricHeroes player “${linked.name}”. Stats come from this.` : `Player ID ${d.cricheroes_id}. Stats appear after their first match is pulled in.`) : 'Paste their CricHeroes profile link so their stats show on the site.'}
      >
        <input
          value={d.cricheroes_link || (d.cricheroes_id ? `https://cricheroes.com/player-profile/${d.cricheroes_id}` : '')}
          onChange={(e) => setD((x) => ({ ...x, cricheroes_link: e.target.value, cricheroes_id: idFromLink(e.target.value) }))}
          className={inp}
          inputMode="url"
          placeholder="https://cricheroes.com/player-profile/…"
        />
      </Field>
      <Field label="Short bio"><textarea rows={3} value={d.bio ?? ''} onChange={(e) => set('bio', e.target.value || null)} className={cn(inp, 'resize-y leading-relaxed')} /></Field>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-navy-2 pt-5">
        <button type="submit" disabled={busy} className={btnRed}>{busy ? 'Saving…' : d.id ? 'Save changes' : 'Add player'}</button>
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        {d.id && <ConfirmButton label="Delete player…" confirmLabel="Tap again to delete" onConfirm={del} className="ml-auto" />}
      </div>
      {d.id && <p className="text-[13px] leading-relaxed text-muted">To take someone off the squad page but keep them on file, switch off “Shown” instead. Either way their runs and wickets stay in past match records.</p>}
    </form>
  )
}

export default function SquadTab({ onChange }: { onChange: () => void }) {
  const toast = useToast()
  const [rows, setRows] = useState<PlayerRow[] | null>(null)
  const [statNames, setStatNames] = useState(new Map<number, StatPlayer>())
  const [editing, setEditing] = useState<Draft | null>(null)
  const [q, setQ] = useState('')
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.from('players').select('*').order('sort_order').then(({ data, error }) => (error ? toast(error.message, true) : setRows(data as PlayerRow[])))
    loadStats().then((s) => setStatNames(new Map(s.players.map((p) => [p.id, p])))).catch(() => {})
  }, [toast])

  const list = useMemo(() => (rows ?? []).filter((r) => r.name.toLowerCase().includes(q.toLowerCase())), [rows, q])
  const open = (d: Draft) => {
    setEditing(d)
    setTimeout(() => panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  async function reorder(next: PlayerRow[]) {
    const all = q ? rows! : next
    setRows(all)
    const updates = all.map((r, i) => ({ id: r.id, sort_order: i + 1 }))
    const results = await Promise.all(updates.map((u) => supabase.from('players').update({ sort_order: u.sort_order }).eq('id', u.id)))
    if (results.some((r) => r.error)) toast('Could not save the new order', true)
    else { toast('Order saved'); onChange() }
  }

  async function setShown(r: PlayerRow, active: boolean) {
    setRows((rs) => rs!.map((x) => (x.id === r.id ? { ...x, active } : x)))
    const { error } = await supabase.from('players').update({ active }).eq('id', r.id)
    if (error) toast(error.message, true)
    else { toast(active ? `${r.name} is shown` : `${r.name} is hidden`); onChange() }
  }

  if (!rows) return <p className="text-muted">Loading squad…</p>
  const shown = rows.filter((r) => r.active).length

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="display text-[56px] sm:text-[72px]">Squad</h1>
          <p className="mt-2 text-[15px] text-muted">{rows.length} players · {shown} shown on the site · drag ⋮⋮ to change the order</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search players" aria-label="Search players" className={cn(inp, 'w-full rounded-full sm:w-60')} />
          <button type="button" onClick={() => open(blank())} className={btnRed}>+ Add player</button>
        </div>
      </div>

      <div className="mt-7 flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex flex-1 flex-col gap-2.5">
          <SortableList items={list} onReorder={reorder}>
            {(r, handle) => (
              <div className={cn('flex items-center gap-2 rounded-2xl border-[1.5px] p-2 pr-3 sm:gap-3', editing?.id === r.id ? 'border-red bg-navy-2' : 'border-navy-2 bg-navy', !r.active && 'opacity-60')}>
                {q ? <span className="w-2" /> : handle}
                <Avatar name={r.name} photo={publicUrl(PHOTO_BUCKET, r.photo_path)} className="h-11 w-11 shrink-0 rounded-full" textClass="text-[19px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-extrabold">{r.name}</p>
                  <p className="truncate text-[13px] text-muted">
                    {[r.role ?? 'No role', r.shirt_number != null ? `#${r.shirt_number}` : null, r.is_captain && 'C', r.is_vice_captain && 'VC', r.is_keeper && 'WK'].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="hidden text-xs font-extrabold text-muted sm:inline">{r.active ? 'Shown' : 'Hidden'}</span>
                <Toggle on={r.active} onChange={(v) => setShown(r, v)} label={`Show ${r.name} on the squad page`} />
                <button type="button" onClick={() => open({ ...r, cricheroes_link: '' })} className={btnSmall}>Edit</button>
              </div>
            )}
          </SortableList>
          {q && <p className="text-[13px] text-muted">Clear the search to drag players into a new order.</p>}
        </div>

        <div ref={panel} className="scroll-mt-20 lg:sticky lg:top-20 lg:w-[480px]">
          {editing ? (
            <Card>
              <Editor
                draft={editing}
                statNames={statNames}
                onClose={() => setEditing(null)}
                onSaved={(row) => {
                  setRows((rs) => (rs!.some((x) => x.id === row.id) ? rs!.map((x) => (x.id === row.id ? row : x)) : [...rs!, row]))
                  setEditing({ ...row, cricheroes_link: '' })
                  onChange()
                }}
                onDeleted={(id) => {
                  setRows((rs) => rs!.filter((x) => x.id !== id))
                  setEditing(null)
                  onChange()
                }}
              />
            </Card>
          ) : (
            <div className="hidden rounded-[20px] border-[1.5px] border-dashed border-line p-8 text-center text-muted lg:block">Tap Edit on a player, or Add player.</div>
          )}
        </div>
      </div>
    </div>
  )
}
