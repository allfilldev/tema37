import Image from 'next/image'
import { Logo } from '@/components/ui/Logo'
import { hoursRows, nextOpenText, type HoursInfo } from '@/lib/hours'
import type { DayHours } from '@/lib/types'

/** Layar Tutup (MTutup): di luar jam buka. "Lihat menu dulu" membuka menu tanpa tombol tambah. */
export function ClosedScreen({ tableNo, info, hours, onBrowse }: { tableNo?: number; info: HoursInfo; hours: DayHours[]; onBrowse: () => void }) {
  const rows = hoursRows(hours)
  const kitchen = rows.find((r) => r.kitchen)?.kitchen
  return (
    <main className="on-dark flex min-h-dvh flex-col bg-ink pb-7 text-white">
      <Logo tone="dark" className="px-5 pt-3.5" />
      <Image
        src="/images/suasana/tutup-kedai.webp"
        alt="Kedai Kuah setelah tutup"
        width={1280}
        height={720}
        sizes="(min-width: 768px) 390px, 100vw"
        className="mx-5 mt-4 h-[210px] w-[calc(100%-40px)] rounded-[20px] object-cover"
        priority
      />
      <div className="flex flex-col gap-3 px-7 pt-6">
        {tableNo !== undefined && <p className="text-sm font-bold text-accent-dark">Meja {tableNo}</p>}
        <h1 className="text-[38px] font-extrabold leading-[1.1] tracking-[-0.02em]">
          Kuah lagi tutup.
          <br />
          Dapur istirahat dulu.
        </h1>
        <p className="text-[17px] leading-normal text-on-dark-2">{nextOpenText(info)}.</p>
        <dl className="mt-3.5 flex flex-col gap-1.5 rounded-[18px] bg-ink-2 p-4 text-[15px]">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-3">
              <dt className="shrink-0 text-on-dark">{r.label}</dt>
              <dd className="text-right">{r.value}</dd>
            </div>
          ))}
          {kitchen && (
            <div className="flex justify-between gap-3">
              <dt className="text-on-dark">Dapur terakhir</dt>
              <dd>{kitchen}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="mt-auto px-5 pt-8">
        <button type="button" onClick={onBrowse} className="flex h-[54px] w-full items-center justify-center rounded-2xl border-[1.5px] border-white text-[15px] font-extrabold">
          Lihat menu dulu
        </button>
      </div>
    </main>
  )
}
