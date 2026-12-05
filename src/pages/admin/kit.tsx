import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, rectSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '@/lib/utils'

export const inp = 'w-full rounded-[10px] border-[1.5px] border-line bg-navy-deep px-3.5 py-3 text-cream placeholder:text-muted/70 focus:border-cream focus:outline-none'
export const btnRed = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-red px-6 font-extrabold text-white hover:bg-red-dark disabled:opacity-50'
export const btnLine = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-line-2 px-5 font-extrabold text-cream hover:border-cream disabled:opacity-50'
export const btnSmall = 'inline-flex min-h-10 items-center justify-center rounded-full border-[1.5px] border-line-2 px-3.5 text-[13px] font-extrabold text-cream hover:border-cream disabled:opacity-50'
export const btnDanger = 'inline-flex min-h-10 items-center justify-center rounded-full px-3 text-[13px] font-extrabold text-red-soft hover:bg-red/15 disabled:opacity-50'

export function Field({ label, children, className, hint }: { label: string; children: ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cn('flex flex-col gap-2 text-[13px] font-bold text-mist', className)}>
      {label}
      {children}
      {hint && <span className="text-xs font-medium text-muted">{hint}</span>}
    </label>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-red' : 'bg-line')}>
      <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-cream transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}

export function Card({ title, children, actions, className }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-[20px] bg-navy p-5 sm:p-7', className)}>
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="display text-[34px] sm:text-[40px]">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

/* ---------- toasts ---------- */
type Toast = { id: number; text: string; bad?: boolean }
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, bad = false) => {
    const id = Date.now() + Math.random()
    setItems((t) => [...t, { id, text, bad }])
    setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), bad ? 6000 : 2800)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div key={t.id} className={cn('rounded-full px-5 py-3 text-sm font-extrabold shadow-xl', t.bad ? 'bg-red text-white' : 'bg-cream text-navy-deep')}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- drag to reorder (mouse, touch and keyboard) ---------- */
export function GripIcon() {
  return (
    <svg aria-hidden="true" width="14" height="22" viewBox="0 0 14 22" fill="currentColor">
      {[4, 11, 18].flatMap((y) => [<circle key={`a${y}`} cx="4" cy={y} r="2" />, <circle key={`b${y}`} cx="10" cy={y} r="2" />])}
    </svg>
  )
}

export function SortableList<T extends { id: string }>({ items, onReorder, grid, children }: { items: T[]; onReorder: (items: T[]) => void; grid?: boolean; children: (item: T, handle: ReactNode) => ReactNode }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  function end(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return
    const from = items.findIndex((i) => i.id === e.active.id)
    const to = items.findIndex((i) => i.id === e.over!.id)
    onReorder(arrayMove(items, from, to))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
      <SortableContext items={items.map((i) => i.id)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        {items.map((item) => (
          <SortableItem key={item.id} id={item.id}>
            {(handle) => children(item, handle)}
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  )
}

function SortableItem({ id, children }: { id: string; children: (handle: ReactNode) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const handle = (
    <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label="Drag to reorder" className="flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-line-2 hover:text-cream active:cursor-grabbing">
      <GripIcon />
    </button>
  )
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, position: 'relative' }} className={isDragging ? 'opacity-80' : ''}>
      {children(handle)}
    </div>
  )
}

/* ---------- images: shrink in the browser before upload ---------- */
export async function shrinkImage(file: File, max: number, quality = 0.85): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  const type = file.type === 'image/png' ? 'image/png' : 'image/webp'
  return new Promise((res) => c.toBlob((b) => res(b ?? file), type, quality))
}
export const extFor = (b: Blob) => (b.type === 'image/png' ? 'png' : b.type === 'image/jpeg' ? 'jpg' : 'webp')

/** Two-step delete: first tap arms it, second tap confirms */
export function ConfirmButton({ label, confirmLabel = 'Tap again to confirm', onConfirm, className }: { label: string; confirmLabel?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false)
  return (
    <button
      type="button"
      className={cn(btnDanger, armed && 'bg-red text-white hover:bg-red', className)}
      onClick={() => {
        if (armed) onConfirm()
        else {
          setArmed(true)
          setTimeout(() => setArmed(false), 3500)
        }
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}
