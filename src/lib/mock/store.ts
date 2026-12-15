'use client'

/**
 * Penyimpanan mock di localStorage. Satu objek KuahDB di kunci `kuah-db-v1`.
 * Tab lain di browser yang sama menerima perubahan lewat event `storage`, jadi tab HP,
 * Dapur, dan Kasir sinkron tanpa polling.
 */
import { useSyncExternalStore } from 'react'
import { wibClock } from '../hours'
import { randomId } from '../id'
import type { KuahDB } from '../types'
import { sweepExpired } from './api'
import { createSeed, DB_VERSION } from './seed'

const KEY = 'kuah-db-v1'
const DEVICE_KEY = 'kuah-device'
const EVENT = 'kuah-db-change'

let cache: KuahDB | null = null
let raw: string | null = null

/** Batas reset harian terakhir: 04.00 WIB (PRD 4.9). */
export function lastResetBoundary(now: number): number {
  const { minutes } = wibClock(now)
  const sinceFour = minutes - 4 * 60
  const base = now - (now % 60_000) - sinceFour * 60_000
  return sinceFour >= 0 ? base : base - 24 * 3600_000
}

function read(): KuahDB {
  const now = Date.now()
  const r = localStorage.getItem(KEY)
  if (r && r === raw && cache) return cache
  if (r) {
    try {
      const db = JSON.parse(r) as KuahDB
      if (db.version === DB_VERSION && db.seededAt >= lastResetBoundary(now)) {
        raw = r
        cache = db
        return db
      }
    } catch {
      /* data rusak: seed ulang */
    }
  }
  // Seed saat dibaca: jangan kirim event di tengah render.
  return write(createSeed(now), false)
}

function write(db: KuahDB, notify = true): KuahDB {
  raw = JSON.stringify(db)
  cache = db
  try {
    localStorage.setItem(KEY, raw)
  } catch {
    /* penyimpanan penuh atau mode privat: tetap jalan di memori */
  }
  if (notify) window.dispatchEvent(new Event(EVENT))
  return db
}

export function getDB(): KuahDB {
  return read()
}

/**
 * Jalankan satu mutasi atomik. Fungsi menerima salinan db; perubahan disimpan bila fungsi selesai tanpa error.
 * Pembayaran kedaluwarsa dirapikan di setiap mutasi (pengganti cron expire-rounds).
 */
export function mutate<T>(fn: (db: KuahDB) => T): T {
  const db = structuredClone(read())
  sweepExpired(db, Date.now())
  const out = fn(db)
  write(db)
  return out
}

export function resetDemo(): void {
  write(createSeed(Date.now()))
}

function subscribe(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(EVENT, cb)
  }
}

/** Database reaktif. null saat render server dan hidrasi pertama. */
export function useDB(): KuahDB | null {
  return useSyncExternalStore(subscribe, read, () => null)
}

/** Id perangkat per tab (sessionStorage), pengganti cookie `kuah_sid`: dua tab = dua HP. */
export function getDeviceId(): string {
  let id = sessionStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = `d_${randomId(12)}`
    sessionStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

const noop = () => () => {}
export function useDeviceId(): string | null {
  return useSyncExternalStore(noop, getDeviceId, () => null)
}
