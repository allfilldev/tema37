import type { CartLine } from './cart-core'
import type { OpenState } from './hours'
import { orderBlockReason } from './mock/api'
import { priceItem } from './pricing'
import type { KuahDB, MenuItem, RoundItemOption } from './types'

export type CartLineView = {
  line: CartLine
  item: MenuItem
  unitPrice: number
  total: number
  options: RoundItemOption[]
  /** Alasan baris tidak bisa dipesan sekarang (habis, dapur tutup, opsi tidak berlaku). */
  blocked: string | null
}

/** Harga keranjang untuk tampilan. Server (mock api) menghitung ulang saat ronde dibuat. */
export function viewCart(db: KuahDB, lines: CartLine[], state: OpenState): { rows: CartLineView[]; subtotal: number; count: number } {
  const rows: CartLineView[] = []
  for (const line of lines) {
    const item = db.items.find((i) => i.id === line.itemId)
    if (!item) continue
    const p = priceItem(item, db.optionGroups, line.optionIds)
    const unitPrice = p.ok ? p.unitPrice : item.price
    rows.push({
      line,
      item,
      unitPrice,
      total: unitPrice * line.qty,
      options: p.ok ? p.options.map(({ group, option }) => ({ groupKey: group.key, groupName: group.name, optionId: option.id, name: option.name, priceDelta: option.priceDelta })) : [],
      blocked: orderBlockReason(db, item.id, state) ?? (p.ok ? null : 'Pilihan perlu diubah'),
    })
  }
  return { rows, subtotal: rows.reduce((a, r) => a + r.total, 0), count: rows.reduce((a, r) => a + r.line.qty, 0) }
}

/** Nomor ronde berikutnya di sesi meja. */
export function nextRoundNumber(db: KuahDB, sessionId: string): number {
  return db.rounds.filter((r) => r.sessionId === sessionId && r.status !== 'DIBATALKAN').length + 1
}
