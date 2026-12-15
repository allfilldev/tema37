'use client'

import { useEffect } from 'react'

/** Layar tetap menyala (struk, angkat tangan) bila browser mendukung Screen Wake Lock. */
export function useWakeLock(active = true) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let alive = true
    const request = () =>
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (alive) lock = l
          else l.release()
        })
        .catch(() => {})
    request()
    const onVis = () => {
      if (document.visibilityState === 'visible') request()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVis)
      lock?.release().catch(() => {})
    }
  }, [active])
}
