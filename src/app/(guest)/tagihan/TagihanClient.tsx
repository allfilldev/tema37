'use client'

import Link from 'next/link'
import { Dock } from '@/components/guest/Dock'
import { GuestGate, type SessionGuest } from '@/components/guest/GuestGate'
import { clock, itemsSummary, PAY_LABEL, StatusChip } from '@/components/ui/labels'
import { latestPayment } from '@/lib/mock/api'
import { isPaidStatus } from '@/lib/order-status'
import { rupiah } from '@/lib/rupiah'

export function TagihanClient() {
  return <GuestGate>{(g) => <Tagihan g={g} />}</GuestGate>
}

/** Tagihan meja (MTagihan): semua ronde lunas dari semua HP di sesi meja. */
function Tagihan({ g }: { g: SessionGuest }) {
  const { db, session, deviceId } = g
  const all = db.rounds.filter((r) => r.sessionId === session.id && r.status !== 'DIBATALKAN')
  const paid = all.filter((r) => isPaidStatus(r.status)).sort((a, b) => (a.paidAt ?? 0) - (b.paidAt ?? 0))
  const myPending = all.filter((r) => r.status === 'MENUNGGU_BAYAR' && r.deviceId === deviceId)
  const anyPending = all.some((r) => r.status === 'MENUNGGU_BAYAR')
  const devices = new Set(paid.map((r) => r.deviceId)).size
  const total = paid.reduce((a, r) => a + r.total, 0)
  const mine = paid.some((r) => r.deviceId === deviceId)
  const s = db.setting

  return (
    <main>
      <header className="px-5 pt-[18px]">
        <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.02em]">Tagihan</h1>
        <p className="mt-1 text-[15px] text-body">
          Meja {g.tableNo} · {paid.length} ronde{devices > 1 ? ` dari ${devices} HP` : ''}
        </p>
      </header>

      {myPending.map((r) => (
        <Link key={r.id} href={`/bayar/${r.id}`} className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-hot-bg px-4 py-3.5 text-hot">
          <span className="flex flex-col">
            <span className="text-sm font-extrabold">Ronde {r.numberInTable} · HP ini · belum dibayar</span>
            <span className="text-[13px]">{itemsSummary(r.items)}</span>
          </span>
          <span className="shrink-0 text-sm font-extrabold">Lanjut bayar ›</span>
        </Link>
      ))}

      <div className="mx-5 mt-4 flex items-end justify-between rounded-3xl bg-accent px-5 py-[18px] text-white">
        <div>
          <span className="block text-sm font-semibold">Sudah dibayar</span>
          <span className="block text-[34px] font-extrabold leading-[1.1] tracking-[-0.02em]">{rupiah(total)}</span>
        </div>
        {paid.length > 0 && !anyPending && <span className="rounded-full bg-white px-2.5 py-[5px] text-xs font-extrabold text-accent-ink">Lunas semua</span>}
      </div>

      <div className="px-5 pt-2" aria-live="polite">
        {paid.length === 0 && <p className="py-6 text-[15px] text-body">Belum ada ronde yang dibayar di meja ini.</p>}
        {paid.map((r) => {
          const p = latestPayment(db, r.id)
          const own = r.deviceId === deviceId
          return (
            <div key={r.id} className="flex flex-col gap-1.5 border-b border-line-soft py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-extrabold">
                  {own ? `Ronde ${r.numberInTable} · HP ini` : 'Ronde dari HP lain'} · {r.paidAt ? clock(r.paidAt) : ''}
                </span>
                <StatusChip status={r.status} />
              </div>
              <p className="text-[13px] leading-[1.45] text-muted">{itemsSummary(r.items)}</p>
              <div className="flex justify-between text-[13px]">
                <span className="text-body">Lunas · {p ? PAY_LABEL[p.method] : 'QRIS'}</span>
                <span className="text-[15px] font-extrabold">{rupiah(r.total)}</span>
              </div>
            </div>
          )
        })}
        <p className="mt-3 text-[12.5px] leading-normal text-muted">
          Total sudah termasuk{[s.serviceOn && ` service ${s.servicePct}%`, s.pb1On && ` PB1 ${s.pb1Pct}%`].filter(Boolean).join(' dan')}. Teman di meja ini bisa pesan dan bayar dari HP masing-masing, semuanya tercatat di sini.
        </p>
      </div>

      <Dock active="tagihan" right={mine ? { label: 'Struk ›', href: '/tagihan/struk', tone: 'light' } : null} />
    </main>
  )
}
