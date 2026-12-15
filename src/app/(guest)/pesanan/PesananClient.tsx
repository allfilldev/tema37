'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Dock } from '@/components/guest/Dock'
import { GuestGate, type SessionGuest } from '@/components/guest/GuestGate'
import { PaySheet } from '@/components/guest/PaySheet'
import { optionSummary } from '@/components/ui/labels'
import { useCart } from '@/lib/cart'
import { MAX_QTY, setQty } from '@/lib/cart-core'
import { nextRoundNumber, viewCart } from '@/lib/cart-view'
import { useOpenOverride } from '@/lib/demo'
import { createRound, payRound, type RoundError } from '@/lib/mock/api'
import { rupiah } from '@/lib/rupiah'
import { guestAction, useHours } from '@/lib/session'
import { computeTotals } from '@/lib/tax'

export function PesananClient() {
  return <GuestGate>{(g) => <Pesanan g={g} />}</GuestGate>
}

/** Keranjang ronde aktif (MPesanan). Belum ke server sampai pengunjung membayar. */
function Pesanan({ g }: { g: SessionGuest }) {
  const router = useRouter()
  const override = useOpenOverride()
  const hours = useHours(g.db, override)
  const [cart, update] = useCart(g.session.id)
  const [paying, setPaying] = useState(false)
  const [bad, setBad] = useState<number[]>([])

  const { db, session } = g
  const state = hours?.state ?? 'BUKA'
  const view = viewCart(db, cart, state)
  const roundNo = nextRoundNumber(db, session.id)
  const pending = db.rounds.find((r) => r.sessionId === session.id && r.deviceId === g.deviceId && r.status === 'MENUNGGU_BAYAR')
  const hasBlocked = view.rows.some((r) => r.blocked)

  const pay = (method: 'QRIS' | 'CASH'): string | null => {
    const lines = cart.map(({ itemId, qty, optionIds, note }) => ({ itemId, qty, optionIds, note }))
    const res = guestAction((d, ctx) => {
      const r = createRound(d, lines, ctx)
      if (!r.ok) return r
      const p = payRound(d, r.round.id, method, ctx)
      return p.ok ? { ok: true as const, roundId: r.round.id } : p
    })
    if (!res.ok) {
      const err = res as RoundError
      if (err.badItemIds) {
        setBad(err.badItemIds)
        setPaying(false)
      }
      if (err.pendingRoundId) router.push(`/bayar/${err.pendingRoundId}`)
      return err.error
    }
    update(() => [])
    router.push(`/bayar/${res.roundId}`)
    return null
  }

  return (
    <main>
      <header className="flex flex-col gap-1 px-5 pt-[18px]">
        <Link href="/menu" className="flex min-h-11 w-fit items-center text-sm font-bold text-accent-ink">
          ‹ Menu
        </Link>
        <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.02em]">Ronde {roundNo}</h1>
        <p className="text-[15px] text-body">{cart.length ? 'Belum ke dapur. Masih bisa ditambah atau diubah.' : 'Belum ada menu di ronde ini.'}</p>
      </header>

      {pending && (
        <Link href={`/bayar/${pending.id}`} className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-hot-bg px-4 py-3.5 text-hot">
          <span className="text-sm font-bold">Ronde {pending.numberInTable} belum dibayar · {rupiah(pending.total)}</span>
          <span className="shrink-0 text-sm font-extrabold">Lanjut bayar ›</span>
        </Link>
      )}

      <div className="flex flex-col gap-2.5 px-5 pt-[18px]">
        {view.rows.map((r) => {
          const isBad = !!r.blocked || bad.includes(r.item.id)
          return (
            <div key={r.line.key} className={`flex gap-3 rounded-[20px] p-3 ${isBad ? 'bg-hot-bg' : 'bg-surface-2'}`}>
              <Image src={r.item.image} alt="" width={76} height={76} className="size-[76px] shrink-0 rounded-2xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <Link href={`/menu?item=${r.item.slug}&edit=${encodeURIComponent(r.line.key)}`} scroll={false} className="text-[15px] font-bold">
                  {r.item.name}
                </Link>
                <p className="text-[12.5px] leading-[1.4] text-muted">{optionSummary(r.options, r.line.note) || 'Tanpa pilihan tambahan'}</p>
                {isBad && <p className="text-xs font-bold text-hot">{r.blocked ?? 'Belum bisa dipesan sekarang'} · hapus dari ronde</p>}
                <div className="mt-auto flex items-center justify-between pt-1.5">
                  <span className="text-[15px] font-extrabold">{rupiah(r.total)}</span>
                  <div className="flex h-9 items-center rounded-full bg-white">
                    <button
                      type="button"
                      onClick={() => update((c) => setQty(c, r.line.key, r.line.qty - 1))}
                      aria-label={r.line.qty === 1 ? `Hapus ${r.item.name}` : `Kurangi ${r.item.name}`}
                      className="size-11 text-lg"
                    >
                      −
                    </button>
                    <span className="w-[18px] text-center font-extrabold" aria-live="polite">
                      {r.line.qty}
                    </span>
                    <button
                      type="button"
                      disabled={r.line.qty >= MAX_QTY}
                      onClick={() => update((c) => setQty(c, r.line.key, r.line.qty + 1))}
                      aria-label={`Tambah ${r.item.name}`}
                      className="size-11 text-lg disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
        <Link href="/menu" className="flex h-12 items-center justify-center rounded-2xl border-[1.5px] border-dashed border-dash text-sm font-bold text-accent-ink">
          + Tambah menu {cart.length ? 'lain' : ''}
        </Link>
      </div>

      {cart.length > 0 && (
        <>
          <div className="flex items-baseline justify-between px-5 pt-4">
            <span className="text-[15px] font-bold">Subtotal ronde {roundNo}</span>
            <span className="text-[22px] font-extrabold">{rupiah(view.subtotal)}</span>
          </div>
          <p className="mx-5 mt-1 text-[13px] text-muted">{hasBlocked ? 'Hapus menu bertanda merah dulu sebelum bayar.' : 'Service dan PB1 ditambahkan saat bayar.'}</p>
        </>
      )}

      <Dock
        active="none"
        right={
          cart.length && !hasBlocked && !pending
            ? { label: `Bayar ronde ${roundNo} ›`, sub: `${rupiah(view.subtotal)} + pajak`, onClick: () => setPaying(true) }
            : null
        }
      />

      <PaySheet
        open={paying}
        onClose={() => setPaying(false)}
        roundNo={roundNo}
        tableNo={g.tableNo}
        itemCount={view.count}
        totals={computeTotals(view.subtotal, db.setting)}
        setting={db.setting}
        onPay={pay}
      />
    </main>
  )
}
