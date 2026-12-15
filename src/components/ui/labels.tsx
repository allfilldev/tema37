import type { Label, RoundItem, RoundStatus } from '@/lib/types'

/** Label menu: selalu ada teks, warna hanya penegas (PRD 9). */
export const LABEL_TEXT: Record<Label, string> = { FAVORIT: 'Favorit', PEDAS: 'Pedas', BARU: 'Baru', VEGETARIAN: 'Vegetarian' }
const LABEL_TONE: Record<Label, string> = {
  FAVORIT: 'text-accent-ink',
  PEDAS: 'text-hot',
  BARU: 'text-ink',
  VEGETARIAN: 'text-ok',
}

export function LabelChip({ label, className = '' }: { label: Label; className?: string }) {
  return <span className={`rounded-full bg-white px-2 py-[3px] text-[11px] font-extrabold ${LABEL_TONE[label]} ${className}`}>{LABEL_TEXT[label]}</span>
}

const STATUS_TONE: Partial<Record<RoundStatus, string>> = {
  DIBAYAR: 'bg-accent-tint text-accent-ink',
  DIMASAK: 'bg-accent-tint text-accent-ink',
  SIAP: 'bg-warn-bg text-warn',
  DIANTAR: 'bg-ok-bg text-ok',
  MENUNGGU_BAYAR: 'bg-hot-bg text-hot',
}

const STATUS_SHORT: Record<RoundStatus, string> = {
  MENUNGGU_BAYAR: 'Belum dibayar',
  DIBAYAR: 'Dibayar',
  DIMASAK: 'Dimasak',
  SIAP: 'Siap',
  DIANTAR: 'Diantar',
  DIBATALKAN: 'Batal',
}

export function StatusChip({ status }: { status: RoundStatus }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${STATUS_TONE[status] ?? 'bg-surface text-muted'}`}>{STATUS_SHORT[status]}</span>
}

/** Ringkasan opsi baris: "Pedas 2 · Jumbo · Telur rebus". */
export function optionSummary(options: { groupKey: string; name: string }[], note?: string): string {
  const parts = options.map((o) => {
    if (o.groupKey === 'pedas') return `Pedas ${o.name}`
    if (o.groupKey === 'es') return o.name === 'Tanpa es' ? o.name : `Es ${o.name.toLowerCase()}`
    if (o.groupKey === 'manis') return `Manis ${o.name.toLowerCase()}`
    if (o.groupKey === 'topping') return `+ ${o.name}`
    return o.name
  })
  if (note) parts.push(note)
  return parts.join(' · ')
}

export function itemsSummary(items: RoundItem[]): string {
  return items.map((i) => `${i.qty > 1 ? `${i.qty}× ` : ''}${i.nameSnapshot}`).join(', ')
}

export const PAY_LABEL = { QRIS: 'QRIS', CASH: 'Tunai di kasir' } as const

/** "19.43" (jam WIB). */
export function clock(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta', hour12: false }).format(ms).replace(':', '.')
}

/** "14 Des 2026". */
export function dateId(ms: number): string {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(ms).replace('.', '')
}
