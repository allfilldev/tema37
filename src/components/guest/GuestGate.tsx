'use client'

import { useGuest, type GuestState } from '@/lib/session'
import type { TableSession } from '@/lib/types'
import { InvalidTable } from './InvalidTable'

export type SessionGuest = GuestState & { session: TableSession; tableNo: number }

/** Render anak hanya bila perangkat punya sesi meja aktif; selain itu layar Meja tidak valid. */
export function GuestGate({ children }: { children: (g: SessionGuest) => React.ReactNode }) {
  const g = useGuest()
  if (!g) return <Loading />
  if (!g.session || g.tableNo === undefined) return <InvalidTable />
  return <>{children(g as SessionGuest)}</>
}

export function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
      <span className="sr-only">Sebentar, lagi dimuat</span>
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-accent motion-safe:animate-pulse-dot" />
    </div>
  )
}
