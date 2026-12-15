'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Dock } from '@/components/guest/Dock'
import { GuestGate, type SessionGuest } from '@/components/guest/GuestGate'
import { Icon, type IconName } from '@/components/ui/Icon'
import { clock } from '@/components/ui/labels'
import { useCart } from '@/lib/cart'
import { viewCart } from '@/lib/cart-view'
import { useWakeLock } from '@/lib/hooks'
import { rupiah } from '@/lib/rupiah'
import { callWaiter } from '@/lib/mock/api'
import { guestAction } from '@/lib/session'

const QUICK: { t: string; icon: IconName }[] = [
  { t: 'Minta air putih', icon: 'water' },
  { t: 'Alat makan', icon: 'cutlery' },
  { t: 'Tisu', icon: 'tissue' },
  { t: 'Minta tagihan', icon: 'bill' },
]

export function PanggilClient() {
  return <GuestGate>{(g) => <Panggil g={g} />}</GuestGate>
}

/** Panggil pelayan (MPanggil). Setelah terkirim: layar Angkat tangan (MAngkatTangan). */
function Panggil({ g }: { g: SessionGuest }) {
  const router = useRouter()
  const callId = useSearchParams().get('c')
  const [other, setOther] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [cart] = useCart(g.session.id)
  const cartView = viewCart(g.db, cart, 'BUKA')
  const call = callId ? g.db.calls.find((c) => c.id === callId && c.deviceId === g.deviceId) : undefined

  const send = (type: string, note?: string) => {
    const res = guestAction((d, ctx) => callWaiter(d, type, note, ctx))
    if (!res.ok) return setError(res.error)
    setError(null)
    setOther('')
    router.push(`/panggil?c=${res.callId}`)
  }

  if (call) return <RaisedHand tableNo={call.tableNo} text={call.note ?? call.type} at={call.createdAt} done={!!call.doneAt} onClose={() => router.push('/panggil')} />

  return (
    <main>
      <header className="px-5 pt-[18px]">
        <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.02em]">Panggil pelayan</h1>
        <p className="mt-1 text-[15px] text-body">Meja {g.tableNo} · butuh apa? Sekali ketuk saja.</p>
      </header>
      {error && (
        <p role="alert" className="mx-5 mt-4 rounded-2xl bg-hot-bg px-4 py-3 text-sm font-semibold text-hot">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2.5 px-5 pt-[18px]">
        {QUICK.map((q) => (
          <button key={q.t} type="button" onClick={() => send(q.t)} className="flex h-[104px] flex-col justify-between rounded-[20px] bg-surface p-4 text-left">
            <Icon name={q.icon} size={26} className="text-accent-ink" />
            <span className="text-base font-extrabold">{q.t}</span>
          </button>
        ))}
      </div>
      <form
        className="mx-5 mt-2.5 flex flex-col gap-2.5 rounded-[20px] border-[1.5px] border-line p-3.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (other.trim()) send('Lainnya', other)
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-[15px] font-extrabold">Lainnya</span>
          <input
            value={other}
            maxLength={80}
            onChange={(e) => setOther(e.target.value)}
            placeholder="Contoh: minta mangkuk kecil"
            className="h-[46px] rounded-xl border-[1.5px] border-line px-3 text-[15px] outline-none focus:border-accent"
          />
        </label>
        <button type="submit" disabled={!other.trim()} className="flex h-[46px] items-center justify-center rounded-xl bg-ink text-sm font-extrabold text-white disabled:opacity-40">
          Kirim
        </button>
      </form>
      <p className="mx-5 mt-3 text-[12.5px] leading-normal text-muted">Permintaan langsung muncul di layar kasir dengan nomor meja. Tunggu sebentar sebelum memanggil lagi.</p>
      <Dock
        active="panggil"
        right={cartView.count > 0 ? { sub: `Pesanan · ${cartView.count} item`, label: `${rupiah(cartView.subtotal)} ›`, href: '/pesanan' } : null}
      />
    </main>
  )
}

function RaisedHand({ tableNo, text, at, done, onClose }: { tableNo: number; text: string; at: number; done: boolean; onClose: () => void }) {
  useWakeLock()
  return (
    <main className="on-dark flex min-h-dvh flex-col items-center justify-center bg-accent px-6 pb-28 text-center text-white">
      <p className="text-base font-bold" aria-live="polite">
        {done ? 'Sudah ditangani kasir' : `Terkirim ke kasir · ${clock(at)}`}
      </p>
      <p className="mt-1 text-sm">Pelayan segera datang. Bisa juga angkat HP ke arah pelayan.</p>
      <p className="mt-[18px] text-[120px] font-extrabold leading-[0.95] tracking-[-0.05em]">{tableNo}</p>
      <p className="mt-1.5 text-[22px] font-extrabold">MEJA</p>
      <div className="mt-[34px] w-full rounded-3xl bg-white p-[22px] text-ink">
        <p className="text-[30px] font-extrabold leading-[1.15]">{text}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="fixed bottom-7 left-1/2 flex h-[54px] w-[calc(100%-48px)] max-w-[382px] -translate-x-1/2 items-center justify-center rounded-2xl border-2 border-white text-[15px] font-extrabold"
      >
        Sudah dilayani, tutup
      </button>
    </main>
  )
}
