'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Logo } from '@/components/ui/Logo'
import { toast } from '@/components/ui/Toast'
import { site, studioWaUrl } from '@/content/site'
import { DEMO_MODE } from '@/lib/demo'
import { hoursRows } from '@/lib/hours'
import { resetDemo, useDB } from '@/lib/mock/store'

/** Info kedai (MInfo) + panel mode demo untuk pembeli tema. */
export function InfoClient() {
  const db = useDB()
  const rows = db ? hoursRows(db.setting.hours) : []
  const open = rows.filter((r) => r.kitchen)
  const closed = rows.filter((r) => !r.kitchen)

  return (
    <main className="pb-7">
      <header className="flex items-center justify-between px-5 pt-[18px]">
        <Link href="/menu" className="flex min-h-11 items-center text-sm font-bold text-accent-ink">
          ‹ Menu
        </Link>
        <Logo withName={false} />
      </header>
      <div className="px-5 pt-3.5">
        <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.02em]">Kuah</h1>
        <p className="mt-1 text-[15px] text-body">{site.brand.about}</p>
      </div>
      <Image src="/images/suasana/info-kedai.webp" alt="Suasana di dalam kedai Kuah" width={1280} height={720} sizes="(min-width: 768px) 390px, 100vw" className="mx-5 mt-4 h-[196px] w-[calc(100%-40px)] rounded-[20px] object-cover" priority />

      <dl className="mx-5 mt-2 flex flex-col">
        <div className="border-b border-line-soft py-3">
          <dt className="text-xs font-bold text-muted">Alamat</dt>
          <dd className="mt-0.5 text-[15px] leading-[1.45]">{site.contact.address}</dd>
          <dd>
            <a href={site.contact.maps} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center text-[13px] font-bold text-accent-ink">
              Buka di Maps
            </a>
          </dd>
        </div>
        <div className="border-b border-line-soft py-3">
          <dt className="text-xs font-bold text-muted">Jam buka</dt>
          {open.map((r) => (
            <dd key={r.label} className="mt-0.5 text-[15px]">
              {r.label}, {r.value} WIB
            </dd>
          ))}
          {open[0] && <dd className="text-[13px] text-body">Dapur terakhir {open[0].kitchen}, minuman sampai tutup</dd>}
          {closed.map((r) => (
            <dd key={r.label} className="text-[13px] text-body">
              {r.label} tutup
            </dd>
          ))}
        </div>
        <div className="border-b border-line-soft py-3">
          <dt className="text-xs font-bold text-muted">Kontak</dt>
          <dd className="mt-0.5 text-[15px]">
            {site.contact.whatsappDisplay} · {site.contact.instagram.handle}
          </dd>
        </div>
      </dl>

      <div className="mx-5 mt-[18px] flex flex-col gap-1.5 rounded-[20px] bg-surface p-4">
        <p className="text-[15px] font-extrabold">Tentang web pesan ini</p>
        <p className="text-[13px] leading-normal text-body">
          Setiap ronde dibayar dulu pakai QRIS atau tunai di kasir, lalu langsung masuk dapur. Status pesanan dan tagihan meja tampil di tab Tagihan.
        </p>
      </div>

      {DEMO_MODE && (
        <div className="mx-5 mt-3 flex flex-col gap-3 rounded-[20px] border-[1.5px] border-dashed border-dash p-4">
          <p className="text-[15px] font-extrabold">Coba mode demo</p>
          <p className="text-[13px] leading-normal text-body">
            Pesanan demo cuma tersimpan di browser ini. Buka layar staf di tab lain (PIN 123456), perubahannya langsung kelihatan di sana. Mau coba pesan bareng teman? Buka dua tab, anggap saja dua HP di meja yang sama.
          </p>
          <div className="flex flex-wrap gap-2 text-[13px] font-bold">
            {[
              ['Meja 12', '/?meja=12'],
              ['Dapur', '/staf/dapur'],
              ['Kasir', '/staf/kasir'],
              ['Admin', '/staf/admin/menu'],
              ['Cetak meja', '/cetak-meja'],
            ].map(([t, href]) => (
              <Link key={href} href={href} target={href.startsWith('/staf') || href === '/cetak-meja' ? '_blank' : undefined} className="flex min-h-10 items-center rounded-full bg-surface px-3.5">
                {t}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 text-[13px] font-bold">
            <span className="flex min-h-10 items-center text-muted">Atur jam:</span>
            {[
              ['Ikut jam asli', 'asli'],
              ['Buka', 'buka'],
              ['Dapur tutup', 'dapur-tutup'],
              ['Tutup', 'tutup'],
            ].map(([t, v]) => (
              <a key={v} href={`/menu?jam=${v}`} className="flex min-h-10 items-center rounded-full bg-surface px-3.5">
                {t}
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              resetDemo()
              toast('Demo sudah kembali seperti awal')
            }}
            className="flex h-11 items-center justify-center rounded-[14px] border-[1.5px] border-ink text-sm font-extrabold"
          >
            Mulai ulang demo
          </button>
        </div>
      )}

      <a href={studioWaUrl} target="_blank" rel="noopener noreferrer" className="mx-5 mt-6 flex h-[52px] items-center justify-center rounded-2xl bg-ink px-4 text-center text-sm font-extrabold text-white">
        Suka tampilannya? {site.studio.label}
      </a>
    </main>
  )
}
