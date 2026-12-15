/** Keranjang ronde aktif (PRD 4.3). Murni, tanpa akses storage. */
export type CartLine = {
  key: string
  itemId: number
  qty: number
  optionIds: number[]
  note?: string
}

export const MAX_QTY = 20
export const NOTE_MAX = 120

export function lineKey(itemId: number, optionIds: number[], note?: string): string {
  return `${itemId}|${[...optionIds].sort((a, b) => a - b).join(',')}|${(note ?? '').trim()}`
}

/** Tambah baris; baris dengan item, opsi, dan catatan sama digabung. */
export function addLine(cart: CartLine[], line: Omit<CartLine, 'key'>): CartLine[] {
  const key = lineKey(line.itemId, line.optionIds, line.note)
  const found = cart.find((l) => l.key === key)
  if (found) return cart.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l))
  return [...cart, { ...line, note: line.note?.trim() || undefined, key }]
}

/** Ganti baris lama (setelah ubah opsi di detail), tetap di posisi yang sama. */
export function replaceLine(cart: CartLine[], oldKey: string, line: Omit<CartLine, 'key'>): CartLine[] {
  const key = lineKey(line.itemId, line.optionIds, line.note)
  const next = { ...line, note: line.note?.trim() || undefined, key }
  const without = cart.filter((l) => l.key !== key || l.key === oldKey)
  return without.map((l) => (l.key === oldKey ? next : l))
}

export function setQty(cart: CartLine[], key: string, qty: number): CartLine[] {
  if (qty <= 0) return cart.filter((l) => l.key !== key)
  return cart.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))
}

export function cartCount(cart: CartLine[]): number {
  return cart.reduce((a, l) => a + l.qty, 0)
}
