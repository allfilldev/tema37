'use client'

import { useState } from 'react'
import { Sheet } from '@/components/ui/Sheet'
import { rupiah } from '@/lib/rupiah'
import type { Totals } from '@/lib/tax'
import type { PayMethod, Setting } from '@/lib/types'
import { DemoBanner } from './DemoBanner'

type Props = {
  open: boolean
  onClose: () => void
  roundNo: number
  tableNo: number
  itemCount: number
  totals: Totals
  setting: Setting
  initial?: PayMethod
  /** Jalankan pembayaran; kembalikan pesan error atau null bila berhasil. */
  onPay: (method: PayMethod) => string | null
}

const METHODS: { id: PayMethod; title: string; desc: string }[] = [
  { id: 'QRIS', title: 'QRIS', desc: 'Bayar pakai aplikasi bank atau e-wallet. Pesanan langsung masuk dapur.' },
  { id: 'CASH', title: 'Tunai di kasir', desc: 'Tunjukkan kode pesanan ke kasir. Masuk dapur setelah kasir konfirmasi.' },
]

/** Bayar ronde (MBayar): ringkasan service dan PB1, pilih QRIS atau tunai. */
export function PaySheet({ open, onClose, roundNo, tableNo, itemCount, totals, setting, initial = 'QRIS', onPay }: Props) {
  const methods = METHODS.filter((m) => m.id === 'QRIS' || setting.cashEnabled)
  const [method, setMethod] = useState<PayMethod>(initial)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <Sheet open={open} onClose={onClose} title={`Bayar ronde ${roundNo}`}>
      <p className="mt-1 text-sm text-body">
        Meja {tableNo} · {itemCount} item · pesanan masuk dapur setelah dibayar
      </p>
      <dl className="mt-3.5 flex flex-col gap-1.5 rounded-[18px] bg-surface px-4 py-3.5 text-sm">
        <Row k="Subtotal" v={rupiah(totals.subtotal)} />
        {setting.serviceOn && <Row k={`Service ${setting.servicePct}%`} v={rupiah(totals.service)} />}
        {setting.pb1On && <Row k={`PB1 ${setting.pb1Pct}%`} v={rupiah(totals.pb1)} />}
        <div className="mt-0.5 flex items-baseline justify-between border-t-[1.5px] border-ink pt-2">
          <dt className="font-extrabold">Total ronde {roundNo}</dt>
          <dd className="text-[22px] font-extrabold">{rupiah(totals.total)}</dd>
        </div>
      </dl>

      <fieldset className="mt-3.5 flex flex-col gap-2">
        <legend className="sr-only">Cara bayar</legend>
        {methods.map((m) => {
          const on = method === m.id
          return (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded-[18px] p-3.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-[2.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                on ? 'border-2 border-accent bg-accent-tint' : 'border-[1.5px] border-line bg-white'
              }`}
            >
              <input type="radio" name="metode" value={m.id} checked={on} onChange={() => setMethod(m.id)} className="peer-input" />
              <span aria-hidden="true" className={`size-[22px] shrink-0 rounded-full ${on ? 'border-[7px] border-accent' : 'border-2 border-dash'}`} />
              <span className="flex-1">
                <span className="block text-base font-extrabold">{m.title}</span>
                <span className="block text-[13px] leading-[1.45] text-body">{m.desc}</span>
              </span>
            </label>
          )
        })}
      </fieldset>

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-hot-bg px-4 py-3 text-sm font-semibold text-hot">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          const err = onPay(method)
          setError(err)
          setBusy(false)
        }}
        className="mt-3.5 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-white disabled:opacity-60"
      >
        Bayar {rupiah(totals.total)} {method === 'QRIS' ? 'pakai QRIS' : 'di kasir'}
      </button>
      <p className="mt-3.5 text-center text-xs leading-normal text-muted">Tanpa biaya tambahan untuk pembayaran QRIS.</p>
      <DemoBanner className="mx-auto mt-3 w-fit" />
    </Sheet>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  )
}
