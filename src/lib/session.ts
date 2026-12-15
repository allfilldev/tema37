'use client'

/** Hook dan aksi sisi pengunjung: membungkus mock api dengan deviceId, jam, dan store. */
import { useEffect, useState } from 'react'
import { getOpenOverride } from './demo'
import { hoursInfo, wibClock, type HoursInfo, type OpenState } from './hours'
import * as api from './mock/api'
import { getDB, getDeviceId, mutate, useDB, useDeviceId } from './mock/store'
import type { KuahDB, TableSession } from './types'

export function guestCtx(): api.Ctx {
  return { deviceId: getDeviceId(), now: Date.now(), openOverride: getOpenOverride() }
}

/** Jalankan aksi pengunjung sebagai satu mutasi. */
export function guestAction<T>(fn: (db: KuahDB, ctx: api.Ctx) => T): T {
  const ctx = guestCtx()
  return mutate((db) => fn(db, ctx))
}

/** Waktu sekarang yang diperbarui berkala (hitung mundur, menit dapur, jam buka). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

export type GuestState = {
  db: KuahDB
  deviceId: string
  session?: TableSession
  tableNo?: number
}

/** Data pengunjung: db, perangkat, dan sesi meja aktif perangkat ini. null sebelum hidrasi. */
export function useGuest(): GuestState | null {
  const db = useDB()
  const deviceId = useDeviceId()
  const now = useNow(30_000)
  if (!db || !deviceId) return null
  const session = api.deviceSession(db, deviceId, now)
  return { db, deviceId, session, tableNo: session ? api.tableNo(db, session.tableId) : undefined }
}

export function useHours(db: KuahDB | null, override: OpenState | null): HoursInfo | null {
  const now = useNow(30_000)
  if (!db) return null
  const info = hoursInfo(db.setting.hours, now)
  if (!override) return info
  // Paksa tutup (demo) saat jam asli masih buka: jam buka berikutnya dihitung dari akhir hari ini.
  const next = override === 'TUTUP' && !info.next ? hoursInfo(db.setting.hours, now + (1439 - wibClock(now).minutes) * 60_000).next : info.next
  return { ...info, state: override, next }
}

export { getDB }
