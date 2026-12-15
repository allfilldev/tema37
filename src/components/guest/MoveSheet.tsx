'use client'

import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet'
import { deviceSession, moveSession } from '@/lib/mock/api'
import { useDB } from '@/lib/mock/store'
import { isPaidStatus } from '@/lib/order-status'
import { rupiah } from '@/lib/rupiah'
import { guestAction, guestCtx } from '@/lib/session'

/** Pindah meja (MPindahMeja): HP dengan sesi aktif memindai QR meja lain. */
export function MoveSheet({ meja, from, to, onDone }: { meja: string; from: number; to: number; onDone: () => void }) {
  const db = useDB()
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(true)

  const ctx = typeof window === 'undefined' ? null : guestCtx()
  const s = db && ctx ? deviceSession(db, ctx.deviceId, ctx.now) : undefined
  const rounds = db && s ? db.rounds.filter((r) => r.sessionId === s.id && isPaidStatus(r.status)) : []
  const paid = rounds.reduce((a, r) => a + r.total, 0)

  const run = (mode: 'pindah' | 'baru') => {
    const res = guestAction((d, c) => moveSession(d, meja, mode, c))
    if (!res.ok) return setError(res.error)
    setOpen(false)
    onDone()
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        setOpen(false)
        onDone()
      }}
      title={`Pindah ke Meja ${to}?`}
      lead={
        <div className="mb-3.5 mt-1.5 flex items-center gap-2.5" aria-hidden="true">
          <span className="rounded-full bg-surface px-3 py-2 text-sm font-extrabold">Meja {from}</span>
          <Icon name="arrow" size={22} />
          <span className="rounded-full bg-accent px-3 py-2 text-sm font-extrabold text-white">Meja {to}</span>
        </div>
      }
    >
      <p className="mt-2 text-[15px] leading-normal text-body">
        HP ini masih punya sesi Meja {from}
        {rounds.length ? `: ${rounds.length} ronde, sudah dibayar ${rupiah(paid)}.` : '.'}
      </p>
      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-hot-bg px-4 py-3 text-sm font-semibold text-hot">
          {error}
        </p>
      )}
      <div className="mt-3.5 flex flex-col gap-3.5">
        <button type="button" onClick={() => run('pindah')} className="flex min-h-14 flex-col items-center justify-center rounded-2xl bg-accent p-2 text-white">
          <span className="text-base font-extrabold">Pindah, sesi ikut pindah</span>
          <span className="text-xs">Pesanan yang belum diantar ikut diarahkan ke Meja {to}</span>
        </button>
        <button type="button" onClick={() => run('baru')} className="flex min-h-14 flex-col items-center justify-center rounded-2xl border-[1.5px] border-ink p-2">
          <span className="text-[15px] font-extrabold">Mulai sesi baru</span>
          <span className="text-xs text-body">Riwayat Meja {from} tetap tersimpan di sistem.</span>
        </button>
        <p className="text-center text-xs leading-normal text-muted">Kasir dan dapur otomatis melihat nomor meja yang baru.</p>
      </div>
    </Sheet>
  )
}
