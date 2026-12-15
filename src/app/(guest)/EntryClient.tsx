'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { InvalidTable } from '@/components/guest/InvalidTable'
import { Loading } from '@/components/guest/GuestGate'
import { MoveSheet } from '@/components/guest/MoveSheet'
import { deviceSession, openSession } from '@/lib/mock/api'
import { getDB } from '@/lib/mock/store'
import { guestAction, guestCtx } from '@/lib/session'

type View = { kind: 'loading' } | { kind: 'invalid' } | { kind: 'move'; meja: string; from: number; to: number }

/** Masuk dari QR `/?meja=12` (PRD 4.1): validasi meja, buat atau gabung sesi, lalu ke /menu. */
export function EntryClient() {
  const router = useRouter()
  const [view, setView] = useState<View>({ kind: 'loading' })

  useEffect(() => {
    const meja = new URLSearchParams(window.location.search).get('meja')
    if (meja === null) {
      const ctx = guestCtx()
      if (deviceSession(getDB(), ctx.deviceId, ctx.now)) router.replace('/menu')
      else setView({ kind: 'invalid' })
      return
    }
    const res = guestAction((db, ctx) => openSession(db, meja, ctx))
    if (res.status === 'ok') router.replace('/menu')
    else if (res.status === 'invalid') setView({ kind: 'invalid' })
    else setView({ kind: 'move', meja, from: res.fromTable, to: res.toTable })
  }, [router])

  if (view.kind === 'invalid') return <InvalidTable />
  if (view.kind === 'move')
    return (
      <div className="min-h-dvh bg-scrim">
        <MoveSheet meja={view.meja} from={view.from} to={view.to} onDone={() => router.replace('/menu')} />
      </div>
    )
  return <Loading />
}
