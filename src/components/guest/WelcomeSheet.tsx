'use client'

import Image from 'next/image'
import { Sheet } from '@/components/ui/Sheet'
import { site, studioWaUrl } from '@/content/site'

const STEPS = ['Pilih menu, atur pedas dan toppingnya', 'Bayar pakai QRIS, pesanan langsung masuk dapur', 'Mau nambah? Pesan ronde berikutnya kapan saja']

/** Sambutan dari QR (MSambut): sekali per sesi per perangkat. */
export function WelcomeSheet({ open, onClose, tableNo, hoursText }: { open: boolean; onClose: () => void; tableNo: number; hoursText: string }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Kamu di Meja ${tableNo}.`}
      lead={
        <Image
          src="/images/suasana/sambut-meja.webp"
          alt="Meja di kedai Kuah dengan mie, es teh, dan kartu QR"
          width={1170}
          height={990}
          sizes="(min-width: 768px) 390px, 100vw"
          className="mb-4 h-[180px] w-full rounded-[20px] object-cover"
          priority
        />
      }
    >
      <p className="mt-1.5 text-base leading-[1.45] text-body">Pesan dari HP ini, nggak perlu nunggu pelayan.</p>
      <ol className="mt-4 flex flex-col gap-3">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-tint font-extrabold text-accent-ink">{i + 1}</span>
            <span className="text-[15px]">{s}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onClose} className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-accent text-base font-extrabold text-white">
        Mulai pesan
      </button>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{hoursText}</span>
        <a href={studioWaUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center font-bold text-accent-ink">
          {site.studio.label}
        </a>
      </div>
    </Sheet>
  )
}
