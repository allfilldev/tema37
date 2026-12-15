/**
 * Pengganti route handler dan server action (PRD 7.3) untuk mode mock.
 * Semua fungsi murni atas objek KuahDB: mengubah `db` di tempat dan mengembalikan hasil.
 * Aturan bisnis (harga, jam, rate limit, transisi status) hanya ada di sini, bukan di komponen.
 * Saat pindah ke backend sungguhan, isi fungsi ini menjadi isi route handler.
 */
import type { CartLine } from '../cart-core'
import { hoursInfo, type OpenState } from '../hours'
import { randomId } from '../id'
import { nextStatus, prevStatus } from '../order-status'
import { demoProvider } from '../payments/demo'
import { priceItem } from '../pricing'
import { computeTotals } from '../tax'
import type { KuahDB, PayMethod, Payment, Round, RoundItem, Staff, StaffRole, TableSession } from '../types'

export type Ctx = { deviceId: string; now: number; openOverride?: OpenState | null }
export type StaffCtx = { staff: Pick<Staff, 'id' | 'role'>; now: number }
export type Fail = { ok: false; error: string }
export type Result<T = object> = ({ ok: true } & T) | Fail

const HOUR = 3_600_000
export const CALL_COOLDOWN_MS = 30_000
export const ROUND_LIMIT_PER_MIN = 10

const fail = (error: string): Fail => ({ ok: false, error })

/* ------------------------------------------------------------------ sesi */

export function isSessionActive(db: KuahDB, s: TableSession, now: number): boolean {
  return !s.closedAt && now - s.lastActivityAt < db.setting.sessionHours * HOUR
}

export function activeSessionForTable(db: KuahDB, tableId: number, now: number): TableSession | undefined {
  return db.sessions.find((s) => s.tableId === tableId && isSessionActive(db, s, now))
}

/** Sesi aktif milik perangkat ini, atau undefined. */
export function deviceSession(db: KuahDB, deviceId: string, now: number): TableSession | undefined {
  const dev = db.devices.find((d) => d.id === deviceId)
  if (!dev) return undefined
  const s = db.sessions.find((x) => x.id === dev.sessionId)
  return s && isSessionActive(db, s, now) ? s : undefined
}

export function tableNo(db: KuahDB, tableId: number): number {
  return Number(db.tables.find((t) => t.id === tableId)?.code ?? tableId)
}

function findTable(db: KuahDB, meja: string) {
  const code = String(meja ?? '').trim()
  return db.tables.find((t) => t.code === code && t.active)
}

function joinSession(db: KuahDB, tableId: number, ctx: Ctx): TableSession {
  let s = activeSessionForTable(db, tableId, ctx.now)
  if (!s) {
    s = { id: `s_${randomId(12)}`, tableId, openedAt: ctx.now, lastActivityAt: ctx.now }
    db.sessions.push(s)
  }
  s.lastActivityAt = ctx.now
  db.devices = db.devices.filter((d) => d.id !== ctx.deviceId)
  db.devices.push({ id: ctx.deviceId, sessionId: s.id, joinedAt: ctx.now })
  return s
}

export type OpenSessionResult =
  | { status: 'invalid' }
  | { status: 'ok'; sessionId: string; tableNo: number }
  | { status: 'move'; fromTable: number; toTable: number }

/** POST /api/sesi: validasi meja, buat atau gabung sesi (PRD 4.1). */
export function openSession(db: KuahDB, meja: string, ctx: Ctx): OpenSessionResult {
  const table = findTable(db, meja)
  if (!table) return { status: 'invalid' }
  const current = deviceSession(db, ctx.deviceId, ctx.now)
  if (current && current.tableId !== table.id) {
    return { status: 'move', fromTable: tableNo(db, current.tableId), toTable: tableNo(db, table.id) }
  }
  const s = current ?? joinSession(db, table.id, ctx)
  s.lastActivityAt = ctx.now
  return { status: 'ok', sessionId: s.id, tableNo: tableNo(db, table.id) }
}

/** POST /api/sesi/pindah: "pindah" membawa sesi ke meja baru, "baru" bergabung ke sesi meja baru. */
export function moveSession(db: KuahDB, meja: string, mode: 'pindah' | 'baru', ctx: Ctx): Result<{ sessionId: string; tableNo: number }> {
  const table = findTable(db, meja)
  if (!table) return fail('Nomor meja ini nggak terdaftar. Coba pindai lagi kartu QR di meja, ya.')
  const current = deviceSession(db, ctx.deviceId, ctx.now)
  if (mode === 'baru' || !current) {
    const s = joinSession(db, table.id, ctx)
    return { ok: true, sessionId: s.id, tableNo: tableNo(db, table.id) }
  }
  if (current.tableId === table.id) return { ok: true, sessionId: current.id, tableNo: tableNo(db, table.id) }
  const occupied = activeSessionForTable(db, table.id, ctx.now)
  if (occupied) return fail(`${table.label} sudah ada yang pakai. Ketuk "Mulai sesi baru" untuk gabung ke meja itu.`)
  db.moves.push({ sessionId: current.id, fromTableId: current.tableId, toTableId: table.id, at: ctx.now })
  current.tableId = table.id
  current.lastActivityAt = ctx.now
  const no = tableNo(db, table.id)
  for (const r of db.rounds) {
    if (r.sessionId === current.id && r.status !== 'DIANTAR' && r.status !== 'DIBATALKAN') {
      r.tableNo = no
      for (const p of db.payments) if (p.roundId === r.id && p.cashCode) p.cashCode = `R${no}-${r.numberInTable}`
    }
  }
  for (const c of db.calls) if (c.sessionId === current.id && !c.doneAt) c.tableNo = no
  return { ok: true, sessionId: current.id, tableNo: no }
}

/* ------------------------------------------------------------------ jam */

export function openState(db: KuahDB, ctx: Pick<Ctx, 'now' | 'openOverride'>): OpenState {
  return ctx.openOverride ?? hoursInfo(db.setting.hours, ctx.now).state
}

/** Alasan item tidak bisa dipesan sekarang, atau null bila bisa. */
export function orderBlockReason(db: KuahDB, itemId: number, state: OpenState): string | null {
  const item = db.items.find((i) => i.id === itemId)
  if (!item) return 'Menu ini sudah nggak ada'
  if (!item.isAvailable) return 'Habis hari ini'
  if (state === 'TUTUP') return 'Kedai lagi tutup'
  if (state === 'DAPUR_TUTUP') {
    const cat = db.categories.find((c) => c.id === item.categoryId)
    if (!cat?.availableAfterKitchen) return 'Dapur tutup'
  }
  return null
}

/* ------------------------------------------------------------------ ronde */

export type RoundError = Fail & { badItemIds?: number[]; pendingRoundId?: string }

/** POST /api/ronde: hitung ulang harga dari menu, tolak item habis atau di luar jam. */
export function createRound(db: KuahDB, lines: Pick<CartLine, 'itemId' | 'qty' | 'optionIds' | 'note'>[], ctx: Ctx): { ok: true; round: Round } | RoundError {
  const s = deviceSession(db, ctx.deviceId, ctx.now)
  if (!s) return fail('HP ini sudah nggak terhubung ke meja. Pindai lagi kartu QR di meja, ya.')
  if (!lines.length) return fail('Ronde ini masih kosong. Pilih menu dulu, ya.')

  const pending = db.rounds.find((r) => r.deviceId === ctx.deviceId && r.sessionId === s.id && r.status === 'MENUNGGU_BAYAR')
  if (pending) return { ok: false, error: `Ronde ${pending.numberInTable} belum dibayar. Bayar yang itu dulu, baru pesan lagi.`, pendingRoundId: pending.id }

  const log = (db.roundLog[ctx.deviceId] ?? []).filter((t) => ctx.now - t < 60_000)
  if (log.length >= ROUND_LIMIT_PER_MIN) return fail('Pesannya terlalu cepat. Tunggu sebentar, lalu coba lagi.')

  const state = openState(db, ctx)
  const bad: number[] = []
  const reasons: string[] = []
  const items: RoundItem[] = []
  for (const l of lines) {
    const reason = orderBlockReason(db, l.itemId, state)
    const item = db.items.find((i) => i.id === l.itemId)
    if (reason || !item) {
      bad.push(l.itemId)
      reasons.push(`${item?.name ?? 'Menu'}: ${reason?.toLowerCase()}`)
      continue
    }
    const qty = Math.floor(l.qty)
    if (!(qty >= 1 && qty <= 20)) return fail('Satu menu bisa dipesan 1 sampai 20 porsi.')
    const price = priceItem(item, db.optionGroups, l.optionIds)
    if (!price.ok) {
      bad.push(l.itemId)
      reasons.push(price.error)
      continue
    }
    const note = l.note?.trim().slice(0, 120) || undefined
    items.push({
      itemId: item.id,
      nameSnapshot: item.name,
      image: item.image,
      unitPrice: price.unitPrice,
      qty,
      options: price.options.map(({ group, option }) => ({ groupKey: group.key, groupName: group.name, optionId: option.id, name: option.name, priceDelta: option.priceDelta })),
      note,
    })
  }
  if (bad.length) return { ok: false, error: `Ada menu yang belum bisa dipesan sekarang. ${reasons.join('. ')}.`, badItemIds: bad }

  const subtotal = items.reduce((a, i) => a + i.unitPrice * i.qty, 0)
  const numberInTable = db.rounds.filter((r) => r.sessionId === s.id && r.status !== 'DIBATALKAN').length + 1
  const round: Round = {
    id: `r_${randomId(12)}`,
    sessionId: s.id,
    deviceId: ctx.deviceId,
    tableNo: tableNo(db, s.tableId),
    numberInTable,
    status: 'MENUNGGU_BAYAR',
    ...computeTotals(subtotal, db.setting),
    createdAt: ctx.now,
    items,
  }
  db.rounds.push(round)
  db.roundLog[ctx.deviceId] = [...log, ctx.now]
  s.lastActivityAt = ctx.now
  return { ok: true, round }
}

function ownRound(db: KuahDB, roundId: string, ctx: Ctx): Round | Fail {
  const s = deviceSession(db, ctx.deviceId, ctx.now)
  const r = db.rounds.find((x) => x.id === roundId)
  if (!r || !s || r.sessionId !== s.id) return fail('Ronde ini nggak ketemu di meja kamu. Mungkin sudah dibatalkan.')
  return r
}

/** Tandai QR lewat expiresAt sebagai EXPIRED (juga dijalankan "cron" di setiap mutasi). */
export function sweepExpired(db: KuahDB, now: number): void {
  for (const p of db.payments) if (p.status === 'PENDING' && p.method === 'QRIS' && p.expiresAt && p.expiresAt <= now) p.status = 'EXPIRED'
}

/** POST /api/ronde/[id]/bayar: buat pembayaran QRIS atau tunai. Pembayaran pending lain dibatalkan (ganti metode). */
export function payRound(db: KuahDB, roundId: string, method: PayMethod, ctx: Ctx): Result<{ payment: Payment }> {
  const r = ownRound(db, roundId, ctx)
  if ('ok' in r) return r
  if (r.status !== 'MENUNGGU_BAYAR') return fail('Ronde ini sudah dibayar atau dibatalkan, jadi nggak perlu dibayar lagi.')
  if (method === 'CASH' && !db.setting.cashEnabled) return fail('Bayar tunai lagi nggak bisa. Pakai QRIS dulu, ya.')
  for (const p of db.payments) if (p.roundId === r.id && p.status === 'PENDING') p.status = 'CANCELLED'
  const base = { id: `p_${randomId(12)}`, roundId: r.id, amount: r.total, createdAt: ctx.now, status: 'PENDING' as const }
  let payment: Payment
  if (method === 'QRIS') {
    const charge = demoProvider.createQris({ orderId: r.id, amount: r.total, expiryMinutes: db.setting.qrisExpiryMinutes, now: ctx.now })
    payment = { ...base, method, provider: demoProvider.name, ...charge }
  } else {
    payment = { ...base, method, provider: 'kasir', cashCode: `R${r.tableNo}-${r.numberInTable}` }
  }
  db.payments.push(payment)
  return { ok: true, payment }
}

/** DELETE /api/ronde/[id]: batalkan ronde yang belum dibayar ("Ubah pesanan dulu"). */
export function cancelRound(db: KuahDB, roundId: string, ctx: Ctx): Result<{ round: Round }> {
  const r = ownRound(db, roundId, ctx)
  if ('ok' in r) return r
  if (r.status !== 'MENUNGGU_BAYAR') return fail('Ronde ini sudah dibayar, jadi pesanannya nggak bisa diubah lagi.')
  r.status = 'DIBATALKAN'
  for (const p of db.payments) if (p.roundId === r.id && p.status === 'PENDING') p.status = 'CANCELLED'
  return { ok: true, round: r }
}

/**
 * Jalur "pembayaran sukses" (sama dengan webhook settlement): idempoten dan cek nominal.
 * Nominal beda → MISMATCH dan tidak masuk dapur.
 */
export function markPaid(db: KuahDB, paymentId: string, grossAmount: number, now: number): Result<{ changed: boolean }> {
  const p = db.payments.find((x) => x.id === paymentId)
  if (!p) return fail('Pembayaran tidak ditemukan.')
  if (p.status === 'PAID') return { ok: true, changed: false }
  const r = db.rounds.find((x) => x.id === p.roundId)
  if (!r) return fail('Ronde ini sudah tidak ada.')
  if (p.status !== 'PENDING') return fail('Pembayaran ini sudah tidak berlaku. Buat pembayaran baru.')
  if (grossAmount !== r.total) {
    p.status = 'MISMATCH'
    return { ok: true, changed: true }
  }
  if (r.status !== 'MENUNGGU_BAYAR') return fail('Ronde ini sudah tidak menunggu pembayaran.')
  p.status = 'PAID'
  p.paidAt = now
  r.status = 'DIBAYAR'
  r.paidAt = now
  db.kitchenSeq += 1
  r.kitchenNo = db.kitchenSeq
  const s = db.sessions.find((x) => x.id === r.sessionId)
  if (s) s.lastActivityAt = now
  return { ok: true, changed: true }
}

/** POST /api/demo/bayar/[id]: simulasi bayar QRIS sukses (hanya mode demo). */
export function simulatePaid(db: KuahDB, roundId: string, ctx: Ctx): Result {
  sweepExpired(db, ctx.now)
  const r = ownRound(db, roundId, ctx)
  if ('ok' in r) return r
  const p = latestPayment(db, r.id)
  if (!p || p.status !== 'PENDING') return fail('QR-nya sudah nggak aktif. Buat QR baru dulu, ya.')
  return markPaid(db, p.id, p.amount, ctx.now)
}

export function latestPayment(db: KuahDB, roundId: string): Payment | undefined {
  return db.payments.filter((p) => p.roundId === roundId).sort((a, b) => b.createdAt - a.createdAt)[0]
}

/* ------------------------------------------------------------------ panggil */

/** POST /api/panggil: maksimal satu panggilan per perangkat per 30 detik. */
export function callWaiter(db: KuahDB, type: string, note: string | undefined, ctx: Ctx): Result<{ callId: string; tableNo: number }> {
  const s = deviceSession(db, ctx.deviceId, ctx.now)
  if (!s) return fail('HP ini sudah nggak terhubung ke meja. Pindai lagi kartu QR di meja, ya.')
  const t = type.trim().slice(0, 40)
  if (!t) return fail('Mau minta apa? Pilih salah satu dulu.')
  const last = db.calls.filter((c) => c.deviceId === ctx.deviceId).sort((a, b) => b.createdAt - a.createdAt)[0]
  if (last && ctx.now - last.createdAt < CALL_COOLDOWN_MS) {
    const wait = Math.ceil((CALL_COOLDOWN_MS - (ctx.now - last.createdAt)) / 1000)
    return fail(`Pelayan sudah dipanggil, tunggu sebentar ya. Bisa panggil lagi dalam ${wait} detik.`)
  }
  const no = tableNo(db, s.tableId)
  const id = `c_${randomId(12)}`
  db.calls.push({ id, sessionId: s.id, deviceId: ctx.deviceId, tableNo: no, type: t, note: note?.trim().slice(0, 80) || undefined, createdAt: ctx.now })
  s.lastActivityAt = ctx.now
  return { ok: true, callId: id, tableNo: no }
}

/* ------------------------------------------------------------------ staf */

function requireRole(ctx: StaffCtx, roles: StaffRole[]): Fail | null {
  return roles.includes(ctx.staff.role) ? null : fail('Peranmu tidak bisa melakukan ini. Minta tolong ke Pemilik.')
}

/** Kasir menerima tunai: pembayaran PAID, ronde masuk dapur. */
export function confirmCash(db: KuahDB, paymentId: string, ctx: StaffCtx): Result {
  const denied = requireRole(ctx, ['KASIR', 'PEMILIK'])
  if (denied) return denied
  const p = db.payments.find((x) => x.id === paymentId)
  if (!p || p.method !== 'CASH') return fail('Pembayaran tunai ini sudah tidak ada.')
  return markPaid(db, p.id, p.amount, ctx.now)
}

/** Kasir membatalkan pesanan tunai. */
export function cancelCash(db: KuahDB, paymentId: string, ctx: StaffCtx): Result {
  const denied = requireRole(ctx, ['KASIR', 'PEMILIK'])
  if (denied) return denied
  const p = db.payments.find((x) => x.id === paymentId)
  if (!p || p.method !== 'CASH' || p.status !== 'PENDING') return fail('Pembayaran tunai ini sudah diproses.')
  p.status = 'CANCELLED'
  const r = db.rounds.find((x) => x.id === p.roundId)
  if (r && r.status === 'MENUNGGU_BAYAR') r.status = 'DIBATALKAN'
  return { ok: true }
}

/** Dapur memajukan status satu langkah. Pemilik boleh mundur satu langkah. */
export function advanceRound(db: KuahDB, roundId: string, ctx: StaffCtx, back = false): Result {
  const r = db.rounds.find((x) => x.id === roundId)
  if (!r) return fail('Ronde ini sudah tidak ada.')
  if (back) {
    const denied = requireRole(ctx, ['PEMILIK'])
    if (denied) return denied
    const prev = prevStatus(r.status)
    if (!prev) return fail('Tiket ini tidak bisa dikembalikan lagi.')
    r.status = prev
    return { ok: true }
  }
  const next = nextStatus(r.status)
  if (!next) return fail('Tiket ini tidak bisa dimajukan lagi.')
  r.status = next
  if (next === 'DIMASAK') r.cookingAt = ctx.now
  if (next === 'SIAP') r.readyAt = ctx.now
  if (next === 'DIANTAR') r.servedAt = ctx.now
  return { ok: true }
}

export function finishCall(db: KuahDB, callId: string, ctx: StaffCtx): Result {
  const denied = requireRole(ctx, ['KASIR', 'PEMILIK'])
  if (denied) return denied
  const c = db.calls.find((x) => x.id === callId)
  if (!c) return fail('Panggilan ini sudah tidak ada.')
  c.doneAt ??= ctx.now
  return { ok: true }
}

/** Kasir mengosongkan meja: sesi ditutup, ronde yang belum dibayar dibatalkan. */
export function closeTable(db: KuahDB, tableId: number, ctx: StaffCtx): Result {
  const denied = requireRole(ctx, ['KASIR', 'PEMILIK'])
  if (denied) return denied
  const s = activeSessionForTable(db, tableId, ctx.now)
  if (!s) return fail('Meja ini sudah kosong.')
  s.closedAt = ctx.now
  for (const r of db.rounds) {
    if (r.sessionId !== s.id || r.status !== 'MENUNGGU_BAYAR') continue
    r.status = 'DIBATALKAN'
    for (const p of db.payments) if (p.roundId === r.id && p.status === 'PENDING') p.status = 'CANCELLED'
  }
  for (const c of db.calls) if (c.sessionId === s.id && !c.doneAt) c.doneAt = ctx.now
  return { ok: true }
}

export type ItemPatch = Partial<{ price: number; isAvailable: boolean; isRecommended: boolean; name: string; description: string }>

export function updateItem(db: KuahDB, itemId: number, patch: ItemPatch, ctx: StaffCtx): Result {
  const denied = requireRole(ctx, ['PEMILIK'])
  if (denied) return denied
  const item = db.items.find((i) => i.id === itemId)
  if (!item) return fail('Menu ini sudah tidak ada.')
  if (patch.price !== undefined && !(Number.isInteger(patch.price) && patch.price >= 0 && patch.price <= 10_000_000)) return fail('Harga harus angka bulat, paling besar Rp10.000.000.')
  if (patch.name !== undefined && !patch.name.trim()) return fail('Nama menu belum diisi.')
  Object.assign(item, patch)
  return { ok: true }
}

export function updateCategory(db: KuahDB, categoryId: number, availableAfterKitchen: boolean, ctx: StaffCtx): Result {
  const denied = requireRole(ctx, ['PEMILIK'])
  if (denied) return denied
  const c = db.categories.find((x) => x.id === categoryId)
  if (!c) return fail('Kategori ini sudah tidak ada.')
  c.availableAfterKitchen = availableAfterKitchen
  return { ok: true }
}
