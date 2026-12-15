import { activeSessionForTable, latestPayment } from './mock/api'
import { isPaidStatus } from './order-status'
import { wibClock } from './hours'
import type { KuahDB, Payment, Round, Table, TableSession, WaiterCall } from './types'

export type TableState = 'KOSONG' | 'AKTIF' | 'TUNGGU_TUNAI'

export type TableView = {
  table: Table
  no: number
  state: TableState
  session?: TableSession
  rounds: Round[]
  paidRounds: number
  paidTotal: number
  calls: WaiterCall[]
  cashPending: Payment[]
}

/** Status meja untuk peta Kasir (PRD 4.7). */
export function tableView(db: KuahDB, table: Table, now: number): TableView {
  const session = activeSessionForTable(db, table.id, now)
  const rounds = session ? db.rounds.filter((r) => r.sessionId === session.id && r.status !== 'DIBATALKAN') : []
  const paid = rounds.filter((r) => isPaidStatus(r.status))
  const cashPending = rounds
    .filter((r) => r.status === 'MENUNGGU_BAYAR')
    .map((r) => latestPayment(db, r.id))
    .filter((p): p is Payment => !!p && p.method === 'CASH' && p.status === 'PENDING')
  const calls = session ? db.calls.filter((c) => c.sessionId === session.id && !c.doneAt) : []
  const state: TableState = !session ? 'KOSONG' : cashPending.length ? 'TUNGGU_TUNAI' : 'AKTIF'
  return {
    table,
    no: Number(table.code),
    state,
    session,
    rounds,
    paidRounds: paid.length,
    paidTotal: paid.reduce((a, r) => a + r.total, 0),
    calls,
    cashPending,
  }
}

/** Awal hari ini (00.00 WIB) dalam ms epoch. */
export function startOfWibDay(now: number): number {
  const { minutes } = wibClock(now)
  const d = new Date(now)
  return now - minutes * 60_000 - d.getUTCSeconds() * 1000 - d.getUTCMilliseconds()
}

/** Ringkasan hari ini untuk Kasir. */
export function todaySummary(db: KuahDB, now: number) {
  const from = startOfWibDay(now)
  const paid = db.payments.filter((p) => p.status === 'PAID' && (p.paidAt ?? 0) >= from)
  const sum = (m: Payment['method']) => paid.filter((p) => p.method === m).reduce((a, p) => a + p.amount, 0)
  return { total: paid.reduce((a, p) => a + p.amount, 0), rounds: paid.length, qris: sum('QRIS'), cash: sum('CASH') }
}
