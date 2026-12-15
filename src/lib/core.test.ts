import { describe, expect, it } from 'vitest'
import { addLine, lineKey, replaceLine, setQty } from './cart-core'
import { hoursInfo, nextOpenText } from './hours'
import { createSeed, DEFAULT_SETTING, OPT, OPTION_GROUPS, seedItems } from './mock/seed'
import { priceItem } from './pricing'
import { rupiah } from './rupiah'
import { computeTotals } from './tax'

describe('pajak (PRD 6, uji wajib)', () => {
  it.each([
    [95000, 4750, 9975, 109725],
    [38000, 1900, 3990, 43890],
    [42000, 2100, 4410, 48510],
  ])('subtotal %i', (subtotal, service, pb1, total) => {
    expect(computeTotals(subtotal, DEFAULT_SETTING)).toEqual({ subtotal, service, pb1, total })
  })

  it('BOTH_ON_SUBTOTAL dan sakelar mati', () => {
    expect(computeTotals(100000, { ...DEFAULT_SETTING, taxOrder: 'BOTH_ON_SUBTOTAL' })).toMatchObject({ pb1: 10000, total: 115000 })
    expect(computeTotals(100000, { ...DEFAULT_SETTING, serviceOn: false, pb1On: false }).total).toBe(100000)
  })
})

describe('harga item', () => {
  const items = seedItems()
  const tomyum = items.find((i) => i.slug === 'mie-tomyum')!

  it('Tom Yum + Jumbo + Telur rebus = Rp39.000', () => {
    const r = priceItem(tomyum, OPTION_GROUPS, [OPT.pedas[2], OPT.jumbo, OPT.telurRebus])
    expect(r.ok && r.unitPrice).toBe(39000)
  })

  it('menolak grup wajib kosong, dua pilihan satu grup, dan topping di luar subset', () => {
    expect(priceItem(tomyum, OPTION_GROUPS, [OPT.jumbo]).ok).toBe(false)
    expect(priceItem(tomyum, OPTION_GROUPS, [OPT.pedas[1], OPT.pedas[2], OPT.biasa]).ok).toBe(false)
    expect(priceItem(tomyum, OPTION_GROUPS, [OPT.pedas[1], OPT.biasa, OPT.ayamKecap]).ok).toBe(false)
  })

  it('format rupiah', () => {
    expect(rupiah(109725)).toBe('Rp109.725')
    expect(rupiah(0)).toBe('Rp0')
  })
})

describe('keranjang', () => {
  it('menggabungkan baris yang sama dan mengganti baris', () => {
    let c = addLine([], { itemId: 1, qty: 1, optionIds: [2, 1] })
    c = addLine(c, { itemId: 1, qty: 2, optionIds: [1, 2] })
    expect(c).toHaveLength(1)
    expect(c[0].qty).toBe(3)
    c = replaceLine(c, c[0].key, { itemId: 1, qty: 3, optionIds: [1, 3] })
    expect(c[0].key).toBe(lineKey(1, [1, 3]))
    expect(setQty(c, c[0].key, 0)).toHaveLength(0)
  })
})

describe('jam buka WIB', () => {
  // 2026-12-14 adalah Senin. WIB = UTC+7.
  const at = (iso: string) => Date.parse(iso)
  const H = createSeed(0).setting.hours

  it('buka, dapur tutup, tutup', () => {
    expect(hoursInfo(H, at('2026-12-14T03:00:00Z')).state).toBe('BUKA') // 10.00
    expect(hoursInfo(H, at('2026-12-14T14:40:00Z')).state).toBe('DAPUR_TUTUP') // 21.40
    expect(hoursInfo(H, at('2026-12-14T15:10:00Z')).state).toBe('TUTUP') // 22.10
    expect(hoursInfo(H, at('2026-12-13T05:00:00Z')).state).toBe('TUTUP') // Minggu
  })

  it('jam buka berikutnya', () => {
    expect(nextOpenText(hoursInfo(H, at('2026-12-13T05:00:00Z')))).toBe('Buka lagi besok, Senin 07.00')
    expect(nextOpenText(hoursInfo(H, at('2026-12-19T15:30:00Z')))).toBe('Buka lagi Senin 07.00') // Sabtu 22.30
    expect(nextOpenText(hoursInfo(H, at('2026-12-14T22:30:00Z')))).toBe('Buka hari ini pukul 07.00') // Selasa 05.30
  })
})

describe('ringkasan jam', () => {
  it('menggabungkan hari dengan jam sama', async () => {
    const { hoursRows } = await import('./hours')
    expect(hoursRows(DEFAULT_SETTING.hours)).toEqual([
      { label: 'Senin sampai Sabtu', value: '07.00 sampai 22.00', kitchen: '21.30' },
      { label: 'Minggu', value: 'Tutup', kitchen: undefined },
    ])
  })
})
