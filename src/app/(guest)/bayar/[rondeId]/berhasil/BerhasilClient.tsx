'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { GuestGate, type SessionGuest } from '@/components/guest/GuestGate'
import { Icon } from '@/components/ui/Icon'
import { clock, PAY_LABEL } from '@/components/ui/labels'
import { toast } from '@/components/ui/Toast'
import { nextRoundNumber } from '@/lib/cart-view'
import { latestPayment } from '@/lib/mock/api'
import { FLOW, GUEST_LABEL, stepIndex } from '@/lib/order-status'
import { rupiah } from '@/lib/rupiah'
import type { Round } from '@/lib/types'

export function BerhasilClient({ roundId }: { roundId: string }) {
  return <GuestGate>{(g) => <Berhasil g={g} roundId={roundId} />}</GuestGate>
}

/** Pembayaran berhasil (MBerhasil) dengan pelacak status yang ikut layar Dapur. */
function Berhasil({ g, roundId }: { g: SessionGuest; roundId: string }) {
  const router = useRouter()
  const round = g.db.rounds.find((r) => r.id === roundId && r.sessionId === g.session.id)
  const step = round ? stepIndex(round.status) : -1

  useEffect(() => {
    if (round && step < 0) router.replace(`/bayar/${round.id}`)
  }, [round, step, router])

  useEffect(() => {
    if (round && step === 0) toast(`Ronde ${round.numberInTable} masuk dapur`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.id])

  if (!round || step < 0) return null
  const payment = latestPayment(g.db, round.id)
  const next = nextRoundNumber(g.db, g.session.id)

  return (
    <main className="flex min-h-dvh flex-col pb-[22px]">
      <div className="flex flex-col gap-2.5 px-6 pt-12">
        <div className="flex size-16 items-center justify-center rounded-[20px] bg-accent text-white motion-safe:animate-pop">
          <Icon name="check" size={32} stroke={3} />
        </div>
        <h1 className="mt-2 text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em]">
          Pembayaran berhasil.
          <br />
          Ronde {round.numberInTable} masuk dapur.
        </h1>
        <p className="text-[15px] text-body">
          {rupiah(round.total)} via {payment ? PAY_LABEL[payment.method] : 'QRIS'} · {round.paidAt ? clock(round.paidAt) : ''} · Meja {round.tableNo}
        </p>
      </div>

      <Tracker round={round} step={step} />
      <p className="mx-6 mt-1.5 text-[13px] text-muted">Status diperbarui otomatis. Bisa juga dilihat di tab Tagihan.</p>

      <div className="mt-auto flex flex-col gap-2.5 px-5 pt-8">
        <Link href="/menu" className="flex h-[54px] items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-white">
          Lapar lagi? Pesan ronde {next}
        </Link>
        <Link href="/tagihan" className="flex h-[50px] items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-extrabold">
          Lihat tagihan meja
        </Link>
      </div>
    </main>
  )
}

export function Tracker({ round, step }: { round: Round; step: number }) {
  const times = [round.paidAt, round.cookingAt, round.readyAt, round.servedAt]
  const desc = [
    '',
    'Dapur sudah menerima pesananmu',
    step >= 2 ? 'Pelayan segera mengantar' : 'Biasanya 10 sampai 15 menit',
    `Pelayan membawa ke Meja ${round.tableNo}`,
  ]
  return (
    <ol className="mx-6 mt-6 flex flex-col" aria-live="polite" aria-label="Status pesanan">
      {FLOW.map((s, i) => {
        const done = i <= step
        const now = i === step + 1
        return (
          <li key={s} className="flex min-h-[58px] gap-3.5" aria-current={i === step ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <span
                className={`flex size-6 items-center justify-center rounded-full text-[13px] font-extrabold text-white transition-colors duration-300 ${
                  done ? 'bg-accent motion-safe:animate-pop' : now ? 'border-[6px] border-accent bg-accent-tint' : 'border-2 border-dash bg-white'
                }`}
              >
                {done && '✓'}
              </span>
              {i < FLOW.length - 1 && <span className={`w-0.5 flex-1 transition-colors duration-300 ${i < step ? 'bg-accent' : 'bg-line'}`} />}
            </div>
            <div className="pt-px">
              <p className={`text-base ${done || now ? 'font-extrabold' : 'font-semibold text-muted'}`}>{GUEST_LABEL[s]}</p>
              <p className="mt-0.5 text-[13px] text-muted">{[times[i] ? clock(times[i]!) : '', desc[i]].filter(Boolean).join(' · ')}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
