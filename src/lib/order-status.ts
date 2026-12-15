import type { RoundStatus } from './types'

/** Urutan status setelah lunas (PRD bagian 5). */
export const FLOW: RoundStatus[] = ['DIBAYAR', 'DIMASAK', 'SIAP', 'DIANTAR']

export const GUEST_LABEL: Record<RoundStatus, string> = {
  MENUNGGU_BAYAR: 'Menunggu bayar',
  DIBAYAR: 'Dibayar',
  DIMASAK: 'Sedang dimasak',
  SIAP: 'Siap',
  DIANTAR: 'Diantar ke meja',
  DIBATALKAN: 'Dibatalkan',
}

/** Label tombol staf untuk memajukan status. */
export const ADVANCE_LABEL: Partial<Record<RoundStatus, string>> = {
  DIBAYAR: 'Mulai masak',
  DIMASAK: 'Siap',
  SIAP: 'Sudah diantar',
}

export function nextStatus(s: RoundStatus): RoundStatus | null {
  const i = FLOW.indexOf(s)
  return i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null
}

export function prevStatus(s: RoundStatus): RoundStatus | null {
  const i = FLOW.indexOf(s)
  return i > 0 ? FLOW[i - 1] : null
}

export function isPaidStatus(s: RoundStatus): boolean {
  return FLOW.includes(s)
}

/** Indeks langkah pelacak (0 sampai 3), -1 bila belum lunas atau batal. */
export function stepIndex(s: RoundStatus): number {
  return FLOW.indexOf(s)
}
