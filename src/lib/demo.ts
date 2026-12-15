'use client'

import { useSyncExternalStore } from 'react'
import type { OpenState } from './hours'

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

const KEY = 'kuah-demo-jam'
const MAP: Record<string, OpenState> = { buka: 'BUKA', 'dapur-tutup': 'DAPUR_TUTUP', tutup: 'TUTUP' }

/**
 * Paksa keadaan jam lewat `?jam=buka|dapur-tutup|tutup` (hanya mode demo) supaya layar
 * Tutup dan Dapur tutup bisa dicoba kapan saja. Disimpan per tab; `?jam=asli` menghapusnya.
 */
export function captureOpenOverride(search: URLSearchParams): void {
  if (!DEMO_MODE) return
  const v = search.get('jam')
  if (v === null) return
  if (v in MAP) sessionStorage.setItem(KEY, v)
  else sessionStorage.removeItem(KEY)
  window.dispatchEvent(new Event(KEY))
}

export function getOpenOverride(): OpenState | null {
  if (!DEMO_MODE || typeof window === 'undefined') return null
  return MAP[sessionStorage.getItem(KEY) ?? ''] ?? null
}

function sub(cb: () => void) {
  window.addEventListener(KEY, cb)
  return () => window.removeEventListener(KEY, cb)
}

export function useOpenOverride(): OpenState | null {
  return useSyncExternalStore(sub, getOpenOverride, () => null)
}
