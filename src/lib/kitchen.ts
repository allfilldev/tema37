import type { Round, RoundStatus } from './types'

export const LATE_MINUTES = 12
export const KITCHEN_COLUMNS: { status: RoundStatus; title: string }[] = [
  { status: 'DIBAYAR', title: 'Baru dibayar' },
  { status: 'DIMASAK', title: 'Dimasak' },
  { status: 'SIAP', title: 'Siap diantar' },
]

/** Urut dari paidAt paling lama. */
export function sortTickets(rounds: Round[]): Round[] {
  return [...rounds].sort((a, b) => (a.paidAt ?? a.createdAt) - (b.paidAt ?? b.createdAt))
}

export function minutesWaiting(r: Round, now: number): number {
  return Math.max(0, Math.floor((now - (r.paidAt ?? r.createdAt)) / 60000))
}

export function isLate(r: Round, now: number): boolean {
  return minutesWaiting(r, now) >= LATE_MINUTES
}

export function ticketsByColumn(rounds: Round[]): Record<string, Round[]> {
  const out: Record<string, Round[]> = {}
  for (const c of KITCHEN_COLUMNS) out[c.status] = sortTickets(rounds.filter((r) => r.status === c.status))
  return out
}
