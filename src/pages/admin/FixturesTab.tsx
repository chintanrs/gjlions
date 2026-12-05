import { supabase } from '@/lib/supabase'
import { useEffect, useState, type FormEvent } from 'react'
import { fmtDate, type Fixture } from '@/lib/data'
import { cn } from '@/lib/utils'
import { Card, ConfirmButton, Field, btnRed, inp, useToast } from './kit'

const empty = { match_date: '', start_time: '', opponent: '', tournament: '', ground: '', city: '', overs: '' }

export default function FixturesTab({ onChange }: { onChange: () => void }) {
  const toast = useToast()
  const [rows, setRows] = useState<Fixture[] | null>(null)
  const [f, setF] = useState(empty)
  const [busy, setBusy] = useState(false)
  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    supabase.from('fixtures').select('*').order('match_date').then(({ data, error }) => (error ? toast(error.message, true) : setRows(data as Fixture[])))
  }, [toast])

  async function add(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const payload = { ...f, overs: f.overs ? Number(f.overs) : null, start_time: f.start_time || null, tournament: f.tournament || null, ground: f.ground || null, city: f.city || null }
    const { data, error } = await supabase.from('fixtures').insert(payload).select().single()
    setBusy(false)
    if (error) return toast(error.message, true)
    setRows((r) => [...(r ?? []), data as Fixture].sort((a, b) => a.match_date.localeCompare(b.match_date)))
    setF(empty)
    toast('Fixture added')
    onChange()
  }

  async function remove(x: Fixture) {
    const { error } = await supabase.from('fixtures').delete().eq('id', x.id)
    if (error) return toast(error.message, true)
    setRows((r) => r!.filter((y) => y.id !== x.id))
    toast('Fixture deleted')
    onChange()
  }

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }))
  const upcoming = (rows ?? []).filter((r) => r.match_date >= today)
  const past = (rows ?? []).filter((r) => r.match_date < today)

  return (
    <div className="flex flex-col gap-6">
      <h1 className="display text-[56px] sm:text-[72px]">Fixtures</h1>
      <Card title="Add a fixture">
        <form onSubmit={add} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_2fr]">
            <Field label="Date"><input type="date" required value={f.match_date} onChange={set('match_date')} className={inp} /></Field>
            <Field label="Start time"><input value={f.start_time} onChange={set('start_time')} className={inp} placeholder="10:00 AM" /></Field>
            <Field label="Opponent"><input required value={f.opponent} onChange={set('opponent')} className={inp} placeholder="Team name" /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr_100px]">
            <Field label="Tournament"><input value={f.tournament} onChange={set('tournament')} className={inp} placeholder="e.g. GTA Premier League" /></Field>
            <Field label="Ground"><input value={f.ground} onChange={set('ground')} className={inp} placeholder="Ground name" /></Field>
            <Field label="City"><input value={f.city} onChange={set('city')} className={inp} placeholder="City" /></Field>
            <Field label="Overs"><input type="number" inputMode="numeric" min={1} max={50} value={f.overs} onChange={set('overs')} className={inp} placeholder="20" /></Field>
          </div>
          <button type="submit" disabled={busy} className={cn(btnRed, 'self-start')}>{busy ? 'Adding…' : 'Add fixture'}</button>
        </form>
      </Card>

      {!rows ? (
        <p className="text-muted">Loading…</p>
      ) : !upcoming.length ? (
        <p className="rounded-[20px] border-[1.5px] border-dashed border-line p-8 text-center text-mist">
          <b className="text-cream">No fixtures yet.</b> The new season starts in spring 2027. Games you add show on the home page and the Matches page, soonest first, and drop off once the date has passed.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          <h2 className="eyebrow text-muted">Upcoming</h2>
          {upcoming.map((x) => <Row key={x.id} x={x} onDelete={() => remove(x)} />)}
        </div>
      )}
      {past.length > 0 && (
        <div className="flex flex-col gap-2.5 opacity-70">
          <h2 className="eyebrow text-muted">Past (no longer shown on the site)</h2>
          {past.map((x) => <Row key={x.id} x={x} onDelete={() => remove(x)} />)}
        </div>
      )}
    </div>
  )
}

function Row({ x, onDelete }: { x: Fixture; onDelete: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-navy p-4">
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">{fmtDate(x.match_date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}{x.start_time ? ` · ${x.start_time}` : ''} — vs {x.opponent}</p>
        <p className="text-[13px] text-muted">{[x.tournament, x.ground, x.city, x.overs ? `${x.overs} overs` : null].filter(Boolean).join(' · ') || 'No details'}</p>
      </div>
      <ConfirmButton label="Delete" onConfirm={onDelete} />
    </div>
  )
}
