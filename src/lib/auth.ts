'use client'

/**
 * Sesi staf mode mock (pengganti cookie `kuah_staff` bertanda tangan).
 * Disimpan di localStorage 12 jam supaya tab Dapur dan Kasir tidak perlu masuk ulang.
 * Salah PIN 5 kali: kunci 5 menit (PRD 4.7).
 */
import { useSyncExternalStore } from 'react'
import { getDB } from './mock/store'
import type { StaffRole } from './types'

export type StaffSession = { id: number; name: string; role: StaffRole; exp: number }

const KEY = 'kuah-staff'
const FAIL_KEY = 'kuah-login-fail'
const EVENT = 'kuah-staff-change'
const TTL = 12 * 3600_000
const MAX_FAIL = 5
const LOCK_MS = 5 * 60_000

/** Tab yang terlihat per peran. */
export const ROLE_TABS: Record<StaffRole, ('dapur' | 'kasir' | 'admin')[]> = {
  DAPUR: ['dapur'],
  KASIR: ['dapur', 'kasir'],
  PEMILIK: ['dapur', 'kasir', 'admin'],
}

export const ROLE_LABEL: Record<StaffRole, string> = { DAPUR: 'Dapur', KASIR: 'Kasir', PEMILIK: 'Pemilik' }

let cacheRaw: string | null = null
let cacheVal: StaffSession | null = null

export function getStaff(): StaffSession | null {
  const raw = localStorage.getItem(KEY)
  if (raw !== cacheRaw) {
    cacheRaw = raw
    try {
      cacheVal = raw ? (JSON.parse(raw) as StaffSession) : null
    } catch {
      cacheVal = null
    }
  }
  return cacheVal && cacheVal.exp > Date.now() ? cacheVal : null
}

function sub(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === KEY) cb()
  }
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', onStorage)
  }
}

/** undefined = belum hidrasi, null = belum masuk. */
export function useStaff(): StaffSession | null | undefined {
  return useSyncExternalStore(sub, getStaff, () => undefined)
}

type FailLog = { count: number; until?: number }

function readFail(): FailLog {
  try {
    return JSON.parse(localStorage.getItem(FAIL_KEY) ?? '') as FailLog
  } catch {
    return { count: 0 }
  }
}

export function lockedUntil(now = Date.now()): number | null {
  const f = readFail()
  return f.until && f.until > now ? f.until : null
}

export function login(staffId: number, pin: string): { ok: true; session: StaffSession } | { ok: false; error: string } {
  const now = Date.now()
  const lock = lockedUntil(now)
  if (lock) return { ok: false, error: `Terlalu sering salah PIN. Coba lagi dalam ${Math.ceil((lock - now) / 60_000)} menit.` }
  const staff = getDB().staff.find((s) => s.id === staffId && s.active)
  if (!staff || staff.pin !== pin) {
    const f = readFail()
    const count = (f.until && f.until <= now ? 0 : f.count) + 1
    localStorage.setItem(FAIL_KEY, JSON.stringify(count >= MAX_FAIL ? { count: 0, until: now + LOCK_MS } : { count }))
    const left = MAX_FAIL - count
    return { ok: false, error: count >= MAX_FAIL ? 'PIN salah 5 kali. Tunggu 5 menit, lalu coba lagi.' : `PIN salah. Masih bisa coba ${left} kali lagi.` }
  }
  localStorage.removeItem(FAIL_KEY)
  const session: StaffSession = { id: staff.id, name: staff.name, role: staff.role, exp: now + TTL }
  localStorage.setItem(KEY, JSON.stringify(session))
  window.dispatchEvent(new Event(EVENT))
  return { ok: true, session }
}

export function logout(): void {
  localStorage.removeItem(KEY)
  window.dispatchEvent(new Event(EVENT))
}
