'use client'

import { QrCode } from '@/components/ui/QrCode'
import { Logo } from '@/components/ui/Logo'
import { tableUrl } from '@/content/site'
import { useDB } from '@/lib/mock/store'

const PER_PAGE = 6

/** Cetak kartu meja (DCetakMeja): A4, 6 kartu per lembar, QR ke /?meja=N. */
export function PrintTables() {
  const db = useDB()
  const tables = db?.tables.filter((t) => t.active) ?? []
  const pages = Array.from({ length: Math.ceil(tables.length / PER_PAGE) }, (_, i) => tables.slice(i * PER_PAGE, i * PER_PAGE + PER_PAGE))
  return (
    <div className="min-h-dvh bg-paper print:bg-white">
      <style>{'@page { size: A4; margin: 0 }'}</style>
      <div className="on-dark no-print sticky top-0 z-10 flex h-[72px] items-center justify-between bg-ink px-6 text-white">
        <div>
          <p className="text-[15px] font-extrabold">Cetak kartu meja</p>
          <p className="text-xs text-on-dark">
            {tables.length} meja · {pages.length} lembar A4 · bar ini tidak ikut dicetak
          </p>
        </div>
        <button type="button" onClick={() => window.print()} className="h-11 rounded-xl bg-accent px-[18px] text-sm font-extrabold text-white">
          Cetak (A4)
        </button>
      </div>
      <div className="flex flex-col items-center-safe gap-6 p-6 print:block print:p-0">
        {pages.map((page, pi) => (
          <section
            key={pi}
            className="grid h-[297mm] w-[210mm] grid-cols-2 grid-rows-3 gap-5 bg-white p-10 print:break-after-page"
            aria-label={`Lembar ${pi + 1}`}
          >
            {page.map((t) => (
              <div key={t.id} className="flex flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-dash p-[18px] text-center">
                <Logo size="sm" className="self-start" />
                <p className="text-[40px] font-extrabold leading-none tracking-[-0.02em]">{t.label}</p>
                <QrCode value={tableUrl(t.code)} size={150} label={`Kode QR ${t.label}`} className="mt-1" />
                <p className="text-[13px] font-bold">Duduk, pindai, pesan.</p>
                <p className="text-[11px] text-muted">Arahkan kamera HP ke kode ini. Bayar dari HP atau di kasir.</p>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
