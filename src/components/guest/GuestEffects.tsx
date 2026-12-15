'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { captureOpenOverride } from '@/lib/demo'

/** Tangkap `?jam=` (mode demo) di setiap navigasi pengunjung. */
export function GuestEffects() {
  const pathname = usePathname()
  useEffect(() => {
    captureOpenOverride(new URLSearchParams(window.location.search))
  }, [pathname])
  return null
}
