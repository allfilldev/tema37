import { describe, expect, it } from 'vitest'
import {
  advanceRound,
  callWaiter,
  cancelRound,
  closeTable,
  confirmCash,
  createRound,
  deviceSession,
  latestPayment,
  markPaid,
  moveSession,
  openSession,
  payRound,
  simulatePaid,
  sweepExpired,
  updateItem,
  type Ctx,
} from './api'
import { createSeed, OPT } from './seed'

const MON_10 = Date.parse('2026-12-14T03:00:00Z') // Senin 10.00 WIB
const kasir = { staff: { id: 1, role: 'KASIR' as const }, now: MON_10 }
const dapur = { staff: { id: 2, role: 'DAPUR' as const }, now: MON_10 }
const pemilik = { staff: { id: 3, role: 'PEMILIK' as const }, now: MON_10 }

function setup() {
  const db = createSeed(MON_10)
  const a: Ctx = { deviceId: 'hp-a', now: MON_10 }
  const b: Ctx = { deviceId: 'hp-b', now: MON_10 }
  return { db, a, b }
}
const id = (db: ReturnType<typeof createSeed>, slug: string) => db.items.find((i) => i.slug === slug)!.id
const tomyum = (db: ReturnType<typeof createSeed>) => ({ itemId: id(db, 'mie-tomyum'), qty: 1, optionIds: [OPT.pedas[2], OPT.jumbo, OPT.telurRebus] })

describe('sesi meja', () => {
  it('meja valid, tidak valid, dan dua HP di sesi yang sama', () => {
    const { db, a, b } = setup()
    expect(openSession(db, '99', a)).toEqual({ status: 'invalid' })
    const ra = openSession(db, '12', a)
    const rb = openSession(db, '12', b)
    expect(ra.status).toBe('ok')
    expect(ra.status === 'ok' && rb.status === 'ok' && ra.sessionId === rb.sessionId).toBe(true)
  })

  it('pindah meja membawa ronde ke nomor meja baru', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    if (!r.ok) throw new Error(r.error)
    expect(openSession(db, '14', a)).toEqual({ status: 'move', fromTable: 12, toTable: 14 })
    const m = moveSession(db, '14', 'pindah', a)
    expect(m.ok).toBe(true)
    expect(db.rounds.find((x) => x.id === r.round.id)!.tableNo).toBe(14)
  })

  it('mulai sesi baru melepas perangkat dari sesi lama', () => {
    const { db, a } = setup()
    const first = openSession(db, '12', a)
    moveSession(db, '14', 'baru', a)
    expect(deviceSession(db, 'hp-a', MON_10)!.id).not.toBe(first.status === 'ok' && first.sessionId)
  })
})

describe('ronde dan bayar', () => {
  it('server menghitung ulang harga dan pajak', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    expect(r.ok && r.round.subtotal).toBe(39000)
    expect(r.ok && r.round.status).toBe('MENUNGGU_BAYAR')
  })

  it('menolak item habis, dapur tutup, dan tutup', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const habis = createRound(db, [{ itemId: id(db, 'mie-goreng-udang'), qty: 1, optionIds: [OPT.pedas[1], OPT.biasa] }], a)
    expect(!habis.ok && habis.badItemIds).toEqual([id(db, 'mie-goreng-udang')])

    const malam = { ...a, openOverride: 'DAPUR_TUTUP' as const }
    expect(createRound(db, [tomyum(db)], malam).ok).toBe(false)
    expect(createRound(db, [{ itemId: id(db, 'es-teler'), qty: 1, optionIds: [] }], malam).ok).toBe(true)

    const { db: db2, a: a2 } = setup()
    openSession(db2, '12', a2)
    expect(createRound(db2, [{ itemId: id(db2, 'es-teler'), qty: 1, optionIds: [] }], { ...a2, openOverride: 'TUTUP' }).ok).toBe(false)
  })

  it('ronde hanya masuk dapur setelah lunas; bayar ganda idempoten', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    if (!r.ok) throw new Error()
    const p = payRound(db, r.round.id, 'QRIS', a)
    if (!p.ok) throw new Error()
    expect(r.round.status).toBe('MENUNGGU_BAYAR')
    expect(markPaid(db, p.payment.id, r.round.total, MON_10)).toEqual({ ok: true, changed: true })
    expect(markPaid(db, p.payment.id, r.round.total, MON_10)).toEqual({ ok: true, changed: false })
    expect(r.round.status).toBe('DIBAYAR')
    expect(r.round.kitchenNo).toBe(5)
  })

  it('nominal beda ditandai MISMATCH dan tidak masuk dapur', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    if (!r.ok) throw new Error()
    const p = payRound(db, r.round.id, 'QRIS', a)
    if (!p.ok) throw new Error()
    markPaid(db, p.payment.id, 1000, MON_10)
    expect(p.payment.status).toBe('MISMATCH')
    expect(r.round.status).toBe('MENUNGGU_BAYAR')
  })

  it('QR kedaluwarsa setelah 15 menit dan QR baru bisa dibuat', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    if (!r.ok) throw new Error()
    payRound(db, r.round.id, 'QRIS', a)
    const later = { ...a, now: MON_10 + 15 * 60_000 }
    sweepExpired(db, later.now)
    expect(latestPayment(db, r.round.id)!.status).toBe('EXPIRED')
    expect(simulatePaid(db, r.round.id, later).ok).toBe(false)
    const p2 = payRound(db, r.round.id, 'QRIS', later)
    expect(p2.ok).toBe(true)
    expect(simulatePaid(db, r.round.id, later).ok).toBe(true)
    expect(r.round.status).toBe('DIBAYAR')
  })

  it('tunai dikonfirmasi kasir; dapur tidak boleh', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    if (!r.ok) throw new Error()
    const p = payRound(db, r.round.id, 'CASH', a)
    if (!p.ok) throw new Error()
    expect(p.payment.cashCode).toBe('R12-1')
    expect(confirmCash(db, p.payment.id, dapur).ok).toBe(false)
    expect(confirmCash(db, p.payment.id, kasir).ok).toBe(true)
    expect(r.round.status).toBe('DIBAYAR')
  })

  it('batal mengembalikan nomor ronde berikutnya', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    const r = createRound(db, [tomyum(db)], a)
    if (!r.ok) throw new Error()
    expect(createRound(db, [tomyum(db)], a).ok).toBe(false) // masih ada ronde menunggu bayar
    cancelRound(db, r.round.id, a)
    const r2 = createRound(db, [tomyum(db)], a)
    expect(r2.ok && r2.round.numberInTable).toBe(1)
  })

  it('status maju satu langkah; hanya pemilik boleh mundur', () => {
    const { db } = setup()
    const r = db.rounds.find((x) => x.id === 'seed-r7')!
    expect(advanceRound(db, r.id, dapur).ok).toBe(true)
    expect(r.status).toBe('DIMASAK')
    expect(advanceRound(db, r.id, dapur, true).ok).toBe(false)
    expect(advanceRound(db, r.id, pemilik, true).ok).toBe(true)
    expect(r.status).toBe('DIBAYAR')
  })
})

describe('panggil, meja, admin', () => {
  it('panggilan kedua dalam 30 detik ditolak', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    expect(callWaiter(db, 'Tisu', undefined, a).ok).toBe(true)
    expect(callWaiter(db, 'Tisu', undefined, { ...a, now: MON_10 + 10_000 }).ok).toBe(false)
    expect(callWaiter(db, 'Tisu', undefined, { ...a, now: MON_10 + 31_000 }).ok).toBe(true)
  })

  it('tutup meja mengakhiri sesi', () => {
    const { db, a } = setup()
    openSession(db, '12', a)
    expect(closeTable(db, 12, kasir).ok).toBe(true)
    expect(deviceSession(db, 'hp-a', MON_10)).toBeUndefined()
  })

  it('hanya pemilik yang bisa mengubah menu', () => {
    const { db } = setup()
    expect(updateItem(db, 1, { isAvailable: false }, kasir).ok).toBe(false)
    expect(updateItem(db, 1, { isAvailable: false }, pemilik).ok).toBe(true)
    expect(db.items[0].isAvailable).toBe(false)
  })
})
