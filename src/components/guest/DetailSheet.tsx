'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { LabelChip } from '@/components/ui/labels'
import { MAX_QTY, NOTE_MAX, type CartLine } from '@/lib/cart-core'
import { defaultOptionIds, itemGroups, priceItem } from '@/lib/pricing'
import { rupiah } from '@/lib/rupiah'
import type { MenuItem, OptionGroup } from '@/lib/types'

type Props = {
  item: MenuItem
  groups: OptionGroup[]
  /** Baris keranjang yang sedang diubah (dari halaman Pesanan). */
  editing?: CartLine
  /** Alasan tidak bisa dipesan: habis, dapur tutup, tutup, atau mode lihat. */
  blocked: string | null
  onClose: () => void
  onSubmit: (line: Omit<CartLine, 'key'>) => void
}

/** Detail item (MDetail): galeri, grup opsi, catatan, jumlah. Harga ikut berubah (lib/pricing). */
export function DetailSheet({ item, groups, editing, blocked, onClose, onSubmit }: Props) {
  const gs = useMemo(() => itemGroups(item, groups), [item, groups])
  const [picked, setPicked] = useState<number[]>(() => editing?.optionIds ?? defaultOptionIds(item, groups))
  const [qty, setQty] = useState(editing?.qty ?? 1)
  const [note, setNote] = useState(editing?.note ?? '')
  const [noteOpen, setNoteOpen] = useState(!!editing?.note)
  const panel = useRef<HTMLDivElement>(null)

  const price = priceItem(item, groups, picked)
  const unit = price.ok ? price.unitPrice : item.price
  const total = unit * qty

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      prev?.focus?.()
    }
  }, [])

  const toggle = (g: OptionGroup, optionId: number) => {
    setPicked((p) => {
      const others = p.filter((id) => !g.options.some((o) => o.id === id))
      if (g.multi) return p.includes(optionId) ? p.filter((id) => id !== optionId) : [...p, optionId]
      return [...others, optionId]
    })
  }

  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
      className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto overscroll-contain bg-accent-tint motion-safe:animate-sheet-in"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <Gallery item={item} />
      <button
        type="button"
        data-autofocus
        onClick={onClose}
        aria-label="Tutup"
        className="absolute left-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white"
      >
        <Icon name="close" size={18} stroke={2.5} />
      </button>

      <div className="relative -mt-[18px] flex min-h-[calc(100dvh-232px)] flex-col gap-[18px] rounded-t-[28px] bg-white px-5 pb-32 pt-[22px]">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3">
            <h1 id="detail-title" className="text-2xl font-extrabold tracking-[-0.01em]">
              {item.name}
            </h1>
            <span className="shrink-0 text-[17px] font-extrabold">{rupiah(item.price)}</span>
          </div>
          {item.compareAtPrice && <p className="text-sm text-muted line-through">Normal {rupiah(item.compareAtPrice)}</p>}
          <p className="text-sm leading-[1.45] text-muted">{item.description}</p>
          {item.labels.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {item.labels.map((l) => (
                <LabelChip key={l} label={l} className="!bg-surface" />
              ))}
            </div>
          )}
        </div>

        {gs.map((g) => (
          <fieldset key={g.id} className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-extrabold">
              {g.name}
              {g.multi && <span className="font-semibold text-muted"> · boleh lebih dari satu</span>}
            </legend>
            <div className={`grid gap-2 ${g.key === 'pedas' ? 'grid-cols-5 !gap-1.5' : g.options.length === 3 && !g.multi ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {g.options.map((o) => {
                const on = picked.includes(o.id)
                const tone = on ? 'bg-accent text-white' : 'bg-surface text-ink'
                return (
                  <label key={o.id} className={`relative flex cursor-pointer rounded-[14px] transition-colors duration-150 has-[:focus-visible]:outline has-[:focus-visible]:outline-[2.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${tone} ${
                    g.key === 'pedas' ? 'h-14 flex-col items-center justify-center gap-px' : o.image ? 'h-[60px] items-center gap-2.5 pl-2 pr-2.5' : 'h-14 flex-col justify-center px-3.5'
                  }`}>
                    <input type={g.multi ? 'checkbox' : 'radio'} name={`g-${g.id}`} checked={on} onChange={() => toggle(g, o.id)} className="peer-input" />
                    {g.key === 'pedas' ? (
                      <>
                        <span className="text-[17px] font-extrabold">{o.name}</span>
                        <span className="h-3 text-[10px] font-semibold">{o.hint}</span>
                      </>
                    ) : o.image ? (
                      <>
                        <Image src={o.image} alt="" width={44} height={44} className="size-11 shrink-0 rounded-[10px] object-cover" />
                        <span className="flex flex-col">
                          <span className="text-[13px] font-extrabold">
                            {on && '✓ '}
                            {o.name}
                          </span>
                          <span className="text-xs font-semibold">+{rupiah(o.priceDelta)}</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[15px] font-extrabold">{o.name}</span>
                        {g.key === 'porsi' && <span className="text-xs font-semibold">{o.priceDelta ? `+${rupiah(o.priceDelta)}` : 'Termasuk'}</span>}
                      </>
                    )}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}

        {noteOpen ? (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-extrabold">Catatan untuk dapur</span>
            <textarea
              value={note}
              maxLength={NOTE_MAX}
              rows={2}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: tanpa daun bawang"
              className="resize-none rounded-xl border-[1.5px] border-line px-3 py-2.5 text-[15px] outline-none focus:border-accent"
            />
            <span className="self-end text-xs text-muted">
              {note.length}/{NOTE_MAX}
            </span>
          </label>
        ) : (
          <button type="button" onClick={() => setNoteOpen(true)} className="min-h-11 self-start text-sm font-bold text-accent-ink">
            + Tambah catatan untuk dapur
          </button>
        )}
        {!price.ok && <p className="text-sm font-semibold text-hot">{price.error}</p>}
      </div>

      <div className="on-dark fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-10 flex h-[66px] w-[calc(100%-24px)] max-w-[406px] -translate-x-1/2 items-center gap-2 rounded-[22px] bg-ink px-2">
        {blocked ? (
          <p className="flex-1 text-center text-[15px] font-extrabold text-on-dark-2">{blocked}</p>
        ) : (
          <>
            <div className="flex items-center text-white">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Kurangi jumlah" className="h-[50px] w-11 text-[22px] disabled:opacity-40">
                −
              </button>
              <span className="w-5 text-center text-[17px] font-extrabold" aria-live="polite" aria-label={`Jumlah ${qty}`}>
                {qty}
              </span>
              <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} disabled={qty >= MAX_QTY} aria-label="Tambah jumlah" className="h-[50px] w-11 text-[22px] disabled:opacity-40">
                +
              </button>
            </div>
            <button
              type="button"
              disabled={!price.ok}
              onClick={() => onSubmit({ itemId: item.id, qty, optionIds: picked, note: note.trim() || undefined })}
              className="flex h-[50px] flex-1 items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-white disabled:opacity-50"
            >
              {editing ? 'Simpan' : 'Tambah'} ·&nbsp;
              <span key={total} className="motion-safe:animate-fade">
                {rupiah(total)}
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/** Galeri: packshot cutout di latar ungu muda, lalu foto dekat dan foto di meja. */
function Gallery({ item }: { item: MenuItem }) {
  const slides = item.gallery.length ? item.gallery : [item.image]
  const [idx, setIdx] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const go = (i: number) => {
    setIdx(i)
    track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })
  }
  const isCut = (s: string) => s.includes('/cut/')
  return (
    <div className="relative h-[250px]">
      <div
        ref={track}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget
          setIdx(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {slides.map((s, i) => (
          <div key={s} className="relative flex h-full w-full shrink-0 snap-center items-center justify-center">
            {isCut(s) ? (
              <Image src={s} alt={i === 0 ? item.name : ''} width={380} height={380} priority={i === 0} className="size-[190px] object-contain" />
            ) : (
              <Image src={s} alt={i === 0 ? item.name : `${item.name}, foto ${i + 1}`} fill sizes="(min-width: 768px) 430px, 100vw" priority={i === 0} className="object-cover" />
            )}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <div className="absolute right-3.5 top-4 flex flex-col gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => go(i)}
                aria-label={`Foto ${i + 1}`}
                aria-current={i === idx}
                className={`relative size-[46px] overflow-hidden rounded-xl bg-white ${i === idx ? 'ring-2 ring-accent' : ''}`}
              >
                <Image src={s} alt="" fill sizes="46px" className={isCut(s) ? 'object-contain p-1' : 'object-cover'} />
              </button>
            ))}
          </div>
          <span className="absolute bottom-[26px] left-1/2 flex -translate-x-1/2 gap-1.5" aria-hidden="true">
            {slides.map((s, i) => (
              <span key={s} className={`h-1.5 rounded-full transition-all duration-200 ${i === idx ? 'w-[18px] bg-accent' : 'w-1.5 bg-accent-soft'}`} />
            ))}
          </span>
        </>
      )}
    </div>
  )
}
