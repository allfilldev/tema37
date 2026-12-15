'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { DemoBanner } from '@/components/guest/DemoBanner'
import { GuestGate, type SessionGuest } from '@/components/guest/GuestGate'
import { PaySheet } from '@/components/guest/PaySheet'
import { Icon } from '@/components/ui/Icon'
import { downloadQrPng, QrCode } from '@/components/ui/QrCode'
import { Sheet } from '@/components/ui/Sheet'
import { readCart, writeCart } from '@/lib/cart'
import { addLine } from '@/lib/cart-core'
import { DEMO_MODE } from '@/lib/demo'
import { cancelRound, latestPayment, payRound, simulatePaid } from '@/lib/mock/api'
import { isPaidStatus } from '@/lib/order-status'
import { rupiah } from '@/lib/rupiah'
import { guestAction, useNow } from '@/lib/session'
import type { PayMethod, Payment, Round } from '@/lib/types'

export function BayarClient({ roundId }: { roundId: string }) {
  return <GuestGate>{(g) => <Bayar g={g} roundId={roundId} />}</GuestGate>
}

/** /bayar/[rondeId]: QRIS (MQris), tunai (MTunai), atau QR kedaluwarsa (MKedaluwarsa). */
function Bayar({ g, roundId }: { g: SessionGuest; roundId: string }) {
  const router = useRouter()
  const now = useNow(1000)
  const [choose, setChoose] = useState(false)
  const round = g.db.rounds.find((r) => r.id === roundId && r.sessionId === g.session.id)
  const payment = round ? latestPayment(g.db, round.id) : undefined
  const paid = !!round && isPaidStatus(round.status)

  // Status berubah lewat store (tab Kasir atau tombol demo): pindah ke Berhasil.
  useEffect(() => {
    if (paid) router.replace(`/bayar/${roundId}/berhasil`)
  }, [paid, roundId, router])

  if (!round) return <Message title="Ronde ini nggak ketemu." body="Mungkin sudah dibatalkan, atau dipesan dari meja lain." />
  if (paid) return <Message title="Pembayaran sudah masuk." body="Sebentar, status pesananmu lagi dibuka..." />
  if (round.status === 'DIBATALKAN') return <Message title={`Ronde ${round.numberInTable} sudah dibatalkan.`} body="Pesanan ini nggak dikirim ke dapur, jadi nggak perlu dibayar." />

  const expired = !!payment && payment.method === 'QRIS' && (payment.status === 'EXPIRED' || (payment.status === 'PENDING' && (payment.expiresAt ?? 0) <= now))
  const active = payment && payment.status === 'PENDING' && !expired ? payment : undefined

  const pay = (method: PayMethod): string | null => {
    const res = guestAction((d, ctx) => payRound(d, round.id, method, ctx))
    if (!res.ok) return res.error
    setChoose(false)
    return null
  }

  const editOrder = () => {
    const res = guestAction((d, ctx) => cancelRound(d, round.id, ctx))
    if (!res.ok) return
    let cart = readCart(g.session.id)
    for (const i of round.items) cart = addLine(cart, { itemId: i.itemId, qty: i.qty, optionIds: i.options.map((o) => o.optionId), note: i.note })
    writeCart(g.session.id, cart)
    router.push('/pesanan')
  }

  const chooser = (
    <PaySheet
      open={choose}
      onClose={() => setChoose(false)}
      roundNo={round.numberInTable}
      tableNo={round.tableNo}
      itemCount={round.items.reduce((a, i) => a + i.qty, 0)}
      totals={round}
      setting={g.db.setting}
      initial={payment?.method}
      onPay={pay}
    />
  )

  if (active?.method === 'CASH') return <Cash round={round} payment={active} onChange={() => setChoose(true)} onQris={() => pay('QRIS')} chooser={chooser} />

  if (active || expired) {
    return (
      <>
        <Qris round={round} payment={(active ?? payment)!} now={now} expired={expired} onChange={() => setChoose(true)} />
        <Sheet open={expired && !choose} onClose={() => {}} dismissible={false} title="QR sudah kedaluwarsa" lead={<ExpiredIcon />}>
          <p className="mt-2 text-[15px] leading-normal text-body">
            Ronde {round.numberInTable} belum dibayar, jadi belum masuk dapur. Isi pesananmu masih tersimpan.
          </p>
          <div className="mt-3.5 flex flex-col gap-3.5">
            <button type="button" onClick={() => pay('QRIS')} className="flex h-14 items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-white">
              Buat QR baru
            </button>
            <button type="button" onClick={editOrder} className="flex h-[52px] items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-extrabold">
              Ubah pesanan dulu
            </button>
            <p className="text-center text-xs leading-normal text-muted">Saldo terpotong tapi halaman ini muncul? Tunjukkan bukti bayar ke kasir.</p>
          </div>
        </Sheet>
        {chooser}
      </>
    )
  }

  // Tidak ada pembayaran aktif (dibatalkan, ganti metode, atau nominal tidak cocok): pilih cara bayar.
  return (
    <main className="flex min-h-dvh flex-col px-5 pb-7 pt-[18px]">
      <Link href="/tagihan" className="flex min-h-11 w-fit items-center text-[15px] font-bold text-accent-ink">
        ‹ Tagihan
      </Link>
      <h1 className="mt-4 text-[30px] font-extrabold leading-tight">Ronde {round.numberInTable} belum dibayar</h1>
      <p className="mt-2 text-[15px] text-body">
        {payment?.status === 'MISMATCH'
          ? 'Jumlah yang masuk nggak sama dengan tagihan, jadi pesanan belum dikirim ke dapur. Tunjukkan bukti bayar ke kasir, atau bayar ulang di sini.'
          : 'Pesananmu masuk dapur setelah dibayar. Pilih cara bayar dulu, ya.'}
      </p>
      <p className="mt-6 text-[34px] font-extrabold">{rupiah(round.total)}</p>
      <div className="mt-auto flex flex-col gap-3 pt-8">
        <button type="button" onClick={() => setChoose(true)} className="flex h-14 items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-white">
          Pilih cara bayar
        </button>
        <button type="button" onClick={editOrder} className="flex h-[52px] items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-extrabold">
          Ubah pesanan dulu
        </button>
      </div>
      {chooser}
    </main>
  )
}

function Qris({ round, payment, now, expired, onChange }: { round: Round; payment: Payment; now: number; expired: boolean; onChange: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const left = Math.max(0, Math.floor(((payment.expiresAt ?? now) - now) / 1000))
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  return (
    <main className="flex min-h-dvh flex-col bg-accent-tint pb-[22px]">
      <div className="flex items-center justify-between px-5 pt-[18px]">
        <button type="button" onClick={onChange} className="min-h-11 text-[15px] font-bold text-accent-ink">
          ‹ Ganti cara bayar
        </button>
        <span className="rounded-full bg-white px-2.5 py-1.5 text-[13px] font-bold" aria-label={`QR masih berlaku ${Math.floor(left / 60)} menit ${left % 60} detik lagi`}>
          {expired ? 'Kedaluwarsa' : `Berlaku ${mmss}`}
        </span>
      </div>

      <div className="mx-5 mt-4 flex flex-col items-center gap-2.5 rounded-[28px] bg-white px-5 py-[22px] text-center">
        <p className="text-[13px] font-extrabold tracking-[.12em]">QRIS</p>
        <p className="text-sm text-body">
          Kuah · Meja {round.tableNo} · Ronde {round.numberInTable}
        </p>
        <QrCode value={payment.qrString ?? ''} size={230} label={`Kode QRIS, pindai untuk bayar ${rupiah(round.total)}`} className={`my-1.5 ${expired ? 'opacity-20' : ''}`} />
        <p className="text-[34px] font-extrabold leading-none tracking-[-0.02em]">{rupiah(round.total)}</p>
        <p className="mt-1 flex items-center gap-2 text-[13px] text-body" aria-live="polite">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-accent motion-safe:animate-pulse-dot" />
          {expired ? 'QR ini sudah nggak berlaku' : 'Menunggu pembayaran...'}
        </p>
      </div>

      <div className="mx-5 mt-3.5 flex flex-col gap-2.5 rounded-[18px] bg-white px-4 py-3.5">
        <p className="text-sm leading-normal">
          <b>Bayar dari HP ini?</b> Simpan QR, buka aplikasi bank atau e-wallet, lalu pilih gambar QR dari galeri.
        </p>
        <button
          type="button"
          onClick={() => downloadQrPng(payment.qrString ?? '', `kuah-meja${round.tableNo}-ronde${round.numberInTable}.png`, `Kuah · ${rupiah(round.total)}`)}
          className="flex h-[46px] items-center justify-center rounded-[14px] border-[1.5px] border-ink text-sm font-extrabold"
        >
          Simpan gambar QR
        </button>
      </div>

      <div className="mt-auto flex flex-col gap-2.5 px-5 pt-6">
        {error && (
          <p role="alert" className="text-center text-sm font-semibold text-hot">
            {error}
          </p>
        )}
        {DEMO_MODE && !expired && (
          <button
            type="button"
            onClick={() => {
              const r = guestAction((d, ctx) => simulatePaid(d, round.id, ctx))
              if (!r.ok) setError(r.error)
            }}
            className="flex h-[52px] items-center justify-center rounded-2xl bg-ink text-[15px] font-extrabold text-white"
          >
            Simulasikan bayar (mode demo)
          </button>
        )}
        <p className="text-center text-xs text-body">Halaman berpindah sendiri begitu pembayaran diterima.</p>
        <DemoBanner className="mx-auto w-fit" />
      </div>
    </main>
  )
}

function Cash({ round, payment, onChange, onQris, chooser }: { round: Round; payment: Payment; onChange: () => void; onQris: () => void; chooser: React.ReactNode }) {
  const count = round.items.reduce((a, i) => a + i.qty, 0)
  return (
    <main className="flex min-h-dvh flex-col pb-[22px]">
      <div className="px-[22px] pt-[18px]">
        <button type="button" onClick={onChange} className="min-h-11 text-[15px] font-bold text-accent-ink">
          ‹ Ganti cara bayar
        </button>
      </div>
      <div className="flex flex-col gap-2 px-[22px] pt-[22px]">
        <h1 className="text-[15px] font-bold">Bayar tunai di kasir</h1>
        <p className="text-[15px] text-body">Tunjukkan kode ini ke kasir.</p>
      </div>
      <div className="mx-[22px] mt-4 border-y-[3px] border-ink py-6 text-center">
        <p className="text-sm font-bold text-muted">Kode pesanan</p>
        <p className="mt-1.5 text-[72px] font-extrabold leading-none tracking-[0.02em]">{payment.cashCode}</p>
        <p className="mt-3 text-[26px] font-extrabold">{rupiah(round.total)}</p>
        <p className="mt-1 text-sm text-body">
          Meja {round.tableNo} · Ronde {round.numberInTable} · {count} item
        </p>
      </div>
      <div className="mx-[22px] mt-[18px] flex items-center gap-3 rounded-2xl bg-accent-tint px-4 py-3.5" aria-live="polite">
        <span aria-hidden="true" className="size-3 shrink-0 rounded-full bg-accent motion-safe:animate-pulse-dot" />
        <span className="text-sm leading-[1.45]">
          <b>Menunggu konfirmasi kasir.</b> Pesanan masuk dapur begitu kasir menerima pembayaran.
        </span>
      </div>
      <div className="mt-auto flex flex-col gap-2.5 px-5 pt-6">
        {DEMO_MODE && (
          <Link href="/staf/kasir" target="_blank" className="flex h-[52px] items-center justify-center rounded-2xl bg-ink text-[15px] font-extrabold text-white">
            Buka layar Kasir (demo) ↗
          </Link>
        )}
        <button type="button" onClick={onQris} className="flex h-12 items-center justify-center text-sm font-bold text-accent-ink">
          Ganti ke QRIS
        </button>
        <DemoBanner className="mx-auto w-fit" />
      </div>
      {chooser}
    </main>
  )
}

function ExpiredIcon() {
  return (
    <div className="mb-3.5 mt-1.5 flex size-14 items-center justify-center rounded-[18px] bg-surface">
      <Icon name="clock" size={26} />
    </div>
  )
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="flex min-h-dvh flex-col justify-center gap-3 px-6">
      <h1 className="text-[28px] font-extrabold leading-tight">{title}</h1>
      <p className="text-[15px] text-body">{body}</p>
      <Link href="/menu" className="mt-4 flex h-[52px] items-center justify-center rounded-2xl bg-accent font-extrabold text-white">
        Kembali ke menu
      </Link>
    </main>
  )
}
