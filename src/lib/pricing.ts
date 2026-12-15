import type { MenuItem, Option, OptionGroup } from './types'

/** Grup opsi yang berlaku untuk satu item, dengan pilihan yang sudah dipersempit. */
export function itemGroups(item: MenuItem, groups: OptionGroup[]): OptionGroup[] {
  return item.optionGroups
    .map((ig) => {
      const g = groups.find((x) => x.id === ig.groupId)
      if (!g) return null
      const options = ig.optionIds?.length ? g.options.filter((o) => ig.optionIds!.includes(o.id)) : g.options
      return { ...g, options: [...options].sort((a, b) => a.sort - b.sort) }
    })
    .filter((g): g is OptionGroup => g !== null)
}

/** Pilihan default (opsi isDefault di grup wajib). */
export function defaultOptionIds(item: MenuItem, groups: OptionGroup[]): number[] {
  return itemGroups(item, groups).flatMap((g) => {
    if (!g.required || g.multi) return []
    const d = g.options.find((o) => o.isDefault) ?? g.options[0]
    return d ? [d.id] : []
  })
}

export type PriceCheck =
  | { ok: true; unitPrice: number; options: { group: OptionGroup; option: Option }[] }
  | { ok: false; error: string }

/** unitPrice = harga dasar + jumlah priceDelta opsi terpilih. Memeriksa grup wajib dan satu pilihan. */
export function priceItem(item: MenuItem, groups: OptionGroup[], optionIds: number[]): PriceCheck {
  const gs = itemGroups(item, groups)
  const picked: { group: OptionGroup; option: Option }[] = []
  for (const id of new Set(optionIds)) {
    const group = gs.find((g) => g.options.some((o) => o.id === id))
    if (!group) return { ok: false, error: `Pilihan ini sudah nggak ada untuk ${item.name}.` }
    picked.push({ group, option: group.options.find((o) => o.id === id)! })
  }
  for (const g of gs) {
    const n = picked.filter((p) => p.group.id === g.id).length
    if (g.required && n === 0) return { ok: false, error: `Pilih ${g.name.toLowerCase()} untuk ${item.name}.` }
    if (!g.multi && n > 1) return { ok: false, error: `${g.name} cukup pilih satu.` }
  }
  const unitPrice = item.price + picked.reduce((a, p) => a + p.option.priceDelta, 0)
  return { ok: true, unitPrice, options: picked }
}

export function lineTotal(unitPrice: number, qty: number): number {
  return unitPrice * qty
}
