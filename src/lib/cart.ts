'use client'

/** Keranjang ronde di localStorage `kuah-cart-v1-<sessionId>` (PRD 7.2). */
import { useCallback, useSyncExternalStore } from 'react'
import type { CartLine } from './cart-core'

const EVENT = 'kuah-cart-change'
const key = (sessionId: string) => `kuah-cart-v1-${sessionId}`
const EMPTY: CartLine[] = []
const cache = new Map<string, { raw: string | null; value: CartLine[] }>()

export function readCart(sessionId: string): CartLine[] {
  const raw = localStorage.getItem(key(sessionId))
  const hit = cache.get(sessionId)
  if (hit && hit.raw === raw) return hit.value
  let value: CartLine[] = EMPTY
  try {
    value = raw ? (JSON.parse(raw) as CartLine[]) : EMPTY
  } catch {
    value = EMPTY
  }
  cache.set(sessionId, { raw, value })
  return value
}

export function writeCart(sessionId: string, lines: CartLine[]): void {
  if (lines.length) localStorage.setItem(key(sessionId), JSON.stringify(lines))
  else localStorage.removeItem(key(sessionId))
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith('kuah-cart-v1-')) cb()
  }
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function useCart(sessionId: string | undefined) {
  const lines = useSyncExternalStore(
    subscribe,
    () => (sessionId ? readCart(sessionId) : EMPTY),
    () => EMPTY,
  )
  const update = useCallback(
    (fn: (l: CartLine[]) => CartLine[]) => {
      if (sessionId) writeCart(sessionId, fn(readCart(sessionId)))
    },
    [sessionId],
  )
  return [lines, update] as const
}
