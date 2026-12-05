import { supabase } from '@/lib/supabase'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Card, Field, Toggle, btnRed, inp, useToast } from './kit'

export default function NoticeTab({ onChange }: { onChange: () => void }) {
  const toast = useToast()
  const [text, setText] = useState<string | null>(null)
  const [on, setOn] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.from('site_settings').select('*').in('key', ['notice', 'notice_on']).then(({ data, error }) => {
      if (error) return toast(error.message, true)
      const m = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]))
      setText(m.notice ?? '')
      setOn(m.notice_on !== 'false')
    })
  }, [toast])

  async function save() {
    setBusy(true)
    const { error } = await supabase.from('site_settings').upsert([
      { key: 'notice', value: text ?? '' },
      { key: 'notice_on', value: on ? 'true' : 'false' },
    ])
    setBusy(false)
    if (error) return toast(error.message, true)
    toast('Banner saved')
    onChange()
  }

  if (text === null) return <p className="text-muted">Loading…</p>
  return (
    <div className="flex flex-col gap-6">
      <h1 className="display text-[56px] sm:text-[72px]">Site notice</h1>
      <Card>
        <p className="mb-5 text-[15px] text-muted">The thin red banner at the top of every page.</p>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <Field label="Banner text" className="flex-1"><input value={text} maxLength={90} onChange={(e) => setText(e.target.value)} className={inp} /></Field>
          <label className="flex min-h-12 items-center gap-3 font-extrabold">Show banner <Toggle on={on} onChange={setOn} label="Show banner" /></label>
          <button type="button" onClick={save} disabled={busy} className={btnRed}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
        <div className="mt-6 overflow-hidden rounded-xl border-[1.5px] border-dashed border-line">
          <p className="eyebrow px-3.5 py-2 text-[11px] text-muted">Preview</p>
          <div className={cn('bg-red px-4 py-2.5 text-center text-white', !on && 'opacity-30')}>
            <span className="eyebrow text-[13px]">{on ? text || ' ' : 'Banner hidden'}</span>
          </div>
        </div>
      </Card>
    </div>
  )
}
