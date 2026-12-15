'use client'

import Link from 'next/link'
import { GuestGate, type SessionGuest } from '@/components/guest/GuestGate'
import { clock, dateId, PAY_LABEL } from '@/components/ui/labels'
import { useWakeLock } from '@/lib/hooks'
import { latestPayment } from '@/lib/mock/api'
import { isPaidStatus } from '@/lib/order-status'
import { rupiah } from '@/lib/rupiah'

export function StrukClient() {
  return <GuestGate>{(g) => <Struk g={g} />}</GuestGate>
}

/** Nomor struk pendek dan stabil per sesi + perangkat: KUH-XXXX. */
function receiptNo(sessionId: string, deviceId: string): string {
  let h = 0
  for (const c of sessionId + deviceId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return `KUH-${(h % 46656).toString(36).toUpperCase().padStart(4, '0')}`
}

/** Struk pembayaran (MStrukTagihan): ronde lunas milik HP ini. */
function Struk({ g }: { g: SessionGuest }) {
  useWakeLock()
  const { db, session, deviceId } = g
  const rounds = db.rounds.filter((r) => r.sessionId === session.id && r.deviceId === deviceId && isPaidStatus(r.status)).sort((a, b) => (a.paidAt ?? 0) - (b.paidAt ?? 0))
  const total = rounds.reduce((a, r) => a + r.total, 0)
  const s = db.setting
  const taxLabel = [s.serviceOn && `Service ${s.servicePct}%`, s.pb1On && `PB1 ${s.pb1Pct}%`].filter(Boolean).join(' + ')

  return (
    <main className="flex min-h-dvh flex-col pb-[22px]">
      <div className="no-print flex items-center justify-between px-[22px] pt-5">
        <Link href="/tagihan" className="flex min-h-11 items-center text-[15px] font-bold text-accent-ink">
          ‹ Tagihan
        </Link>
        <span className="text-[13px] text-muted">Struk HP ini</span>
      </div>
      <div className="mx-[22px] mt-3.5 border-y-[3px] border-ink py-3.5 text-center">
        <p className="text-[22px] font-extrabold">Kuah</p>
        <p className="mt-1 text-sm text-body">
          Meja {g.tableNo} · {dateId(rounds[0]?.paidAt ?? Date.now())} · No. {receiptNo(session.id, deviceId)}
        </p>
      </div>
      <div className="px-[22px] pt-1.5">
        {rounds.length === 0 && <p className="py-6 text-center text-[15px] text-body">Belum ada ronde lunas dari HP ini.</p>}
        {rounds.map((r) => {
          const p = latestPayment(db, r.id)
          return (
            <div key={r.id} className="flex flex-col gap-1 border-b border-dashed border-dash py-3">
              <div className="flex justify-between text-[15px] font-extrabold">
                <span>
                  Ronde {r.numberInTable} · {r.paidAt ? clock(r.paidAt) : ''}
                </span>
                <span>{p ? PAY_LABEL[p.method] : ''}</span>
              </div>
              {r.items.map((i, idx) => (
                <div key={idx} className="flex justify-between gap-3 text-[15px]">
                  <span>
                    {i.qty}× {i.nameSnapshot}
                  </span>
                  <span>{rupiah(i.unitPrice * i.qty)}</span>
                </div>
              ))}
              {taxLabel && (
                <div className="flex justify-between text-[13px] text-body">
                  <span>{taxLabel}</span>
                  <span>{rupiah(r.service + r.pb1)}</span>
                </div>
              )}
              <div className="flex justify-between text-[15px] font-extrabold">
                <span>Dibayar</span>
                <span>{rupiah(r.total)}</span>
              </div>
            </div>
          )
        })}
        <div className="mt-2.5 flex items-baseline justify-between border-t-[3px] border-ink pt-2">
          <span className="text-[17px] font-extrabold">Total dibayar</span>
          <span className="text-[26px] font-extrabold">{rupiah(total)}</span>
        </div>
        <p className="mt-2 text-center text-xs text-muted">Lunas. Pesanan dari HP lain punya struk sendiri.</p>
      </div>
      <div className="no-print mt-auto flex gap-2.5 px-5 pt-8">
        <button type="button" onClick={() => window.print()} className="flex h-[52px] flex-1 items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-extrabold">
          Simpan struk
        </button>
        <Link href="/menu" className="flex h-[52px] flex-1 items-center justify-center rounded-2xl bg-ink text-[15px] font-extrabold text-white">
          Selesai
        </Link>
      </div>
    </main>
  )
}
