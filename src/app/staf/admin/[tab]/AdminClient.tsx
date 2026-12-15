'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { LABEL_TEXT } from '@/components/ui/labels'
import { toast } from '@/components/ui/Toast'
import { DEMO_MODE } from '@/lib/demo'
import { updateCategory, updateItem } from '@/lib/mock/api'
import { resetDemo, useDB } from '@/lib/mock/store'
import { rupiah } from '@/lib/rupiah'
import { staffAction } from '@/lib/staff-actions'
import type { KuahDB, MenuItem } from '@/lib/types'
import { ADMIN_TABS } from './tabs'


export function AdminClient({ tab }: { tab: string }) {
  const db = useDB()
  const current = ADMIN_TABS.find((t) => t.id === tab)!
  return (
    <main className="flex flex-col gap-4 px-6 pb-8 pt-4 lg:flex-row">
      <nav aria-label="Pengaturan" className="flex shrink-0 flex-col gap-0.5 self-start rounded-[18px] bg-white p-2.5 lg:w-[220px]">
        {ADMIN_TABS.map((t) =>
          t.ready ? (
            <Link
              key={t.id}
              href={`/staf/admin/${t.id}`}
              aria-current={t.id === tab ? 'page' : undefined}
              className={`flex h-11 items-center rounded-xl px-3 text-sm ${t.id === tab ? 'bg-accent-tint font-extrabold text-accent-ink' : 'font-semibold'}`}
            >
              {t.label}
            </Link>
          ) : (
            <span key={t.id} className="flex h-11 items-center justify-between rounded-xl px-3 text-sm font-semibold text-muted" aria-disabled="true">
              {t.label}
              <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold">Segera</span>
            </span>
          ),
        )}
        <hr className="my-1.5 border-line-soft" />
        <Link href="/staf/admin/meja/cetak" className="flex h-11 items-center rounded-xl px-3 text-sm font-semibold text-accent-ink">
          Cetak kartu QR meja ↗
        </Link>
        {DEMO_MODE && (
          <button
            type="button"
            onClick={() => {
              resetDemo()
              toast('Demo sudah kembali seperti awal')
            }}
            className="flex h-11 items-center rounded-xl px-3 text-left text-sm font-semibold text-muted hover:bg-surface"
          >
            Mulai ulang demo
          </button>
        )}
      </nav>
      <section className="flex min-w-0 flex-1 flex-col gap-3 rounded-[18px] bg-white px-5 py-[18px]">
        {!db ? null : current.ready ? <MenuTab db={db} /> : <ComingSoon label={current.label} />}
      </section>
    </main>
  )
}

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-2 py-10 text-center">
      <h1 className="text-[22px] font-extrabold">{label}</h1>
      <p className="text-sm text-muted">Bagian ini masih disiapkan. Untuk sekarang, menu bisa diatur dari tab Menu.</p>
    </div>
  )
}

const COLS = 'grid grid-cols-[52px_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_110px_120px] items-center gap-x-3'

function MenuTab({ db }: { db: KuahDB }) {
  const [q, setQ] = useState('')
  const rows = db.items.filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.categoryId - b.categoryId || a.sort - b.sort)
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-extrabold">Menu</h1>
          <p className="mt-0.5 text-[13px] text-muted">{db.items.length} menu · perubahan langsung tampil di HP pengunjung</p>
        </div>
        <div className="flex gap-2">
          <label className="flex h-[42px] w-[220px] items-center rounded-xl bg-surface px-3 focus-within:outline focus-within:outline-[2.5px] focus-within:outline-accent">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu" aria-label="Cari menu" className="w-full bg-transparent text-sm outline-none" />
          </label>
          <button type="button" disabled title="Form tambah menu masih disiapkan" className="h-[42px] rounded-xl bg-accent px-4 text-sm font-extrabold text-white disabled:opacity-40">
            + Tambah menu
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[760px]" role="table" aria-label="Daftar menu">
          <div role="row" className={`${COLS} border-b border-line pb-1.5 text-xs font-bold text-muted`}>
            <span role="columnheader" />
            <span role="columnheader">Nama</span>
            <span role="columnheader">Kategori</span>
            <span role="columnheader">Harga</span>
            <span role="columnheader">Label</span>
            <span role="columnheader">Tersedia</span>
            <span role="columnheader">Setelah dapur tutup</span>
          </div>
          {rows.map((i) => (
            <Row key={i.id} item={i} db={db} />
          ))}
        </div>
      </div>
    </>
  )
}

function Row({ item, db }: { item: MenuItem; db: KuahDB }) {
  const cat = db.categories.find((c) => c.id === item.categoryId)!
  const [editing, setEditing] = useState(false)
  const [price, setPrice] = useState(String(item.price))
  const savePrice = () => {
    const n = Number(price.replace(/\D/g, ''))
    if (n !== item.price && staffAction((d, ctx) => updateItem(d, item.id, { price: n }, ctx))) toast(`Harga ${item.name} jadi ${rupiah(n)}`)
    setEditing(false)
  }
  return (
    <div role="row" className={`${COLS} h-[50px] border-b border-line-soft text-sm`}>
      <span role="cell" className="relative size-10 overflow-hidden rounded-[10px] bg-surface">
        <Image src={item.image} alt="" fill sizes="40px" className="object-cover" />
      </span>
      <span role="cell" className="truncate font-bold">
        {item.name}
      </span>
      <span role="cell" className="text-body">
        {cat.name}
      </span>
      <span role="cell">
        {editing ? (
          <input
            autoFocus
            inputMode="numeric"
            value={price}
            aria-label={`Harga ${item.name}`}
            onChange={(e) => setPrice(e.target.value)}
            onBlur={savePrice}
            onKeyDown={(e) => {
              if (e.key === 'Enter') savePrice()
              if (e.key === 'Escape') {
                setPrice(String(item.price))
                setEditing(false)
              }
            }}
            className="h-9 w-24 rounded-lg border-[1.5px] border-accent px-2 outline-none"
          />
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="h-9 rounded-lg px-1 hover:bg-surface" title="Ubah harga">
            {rupiah(item.price)}
          </button>
        )}
      </span>
      <span role="cell" className="truncate text-body">
        {item.labels.map((l) => LABEL_TEXT[l]).join(', ') || '·'}
      </span>
      <span role="cell">
        <Switch
          on={item.isAvailable}
          label={`${item.name} tersedia hari ini`}
          onToggle={() => staffAction((d, ctx) => updateItem(d, item.id, { isAvailable: !item.isAvailable }, ctx))}
        />
      </span>
      <span role="cell">
        <button
          type="button"
          onClick={() => staffAction((d, ctx) => updateCategory(d, cat.id, !cat.availableAfterKitchen, ctx)) && toast(`Diubah untuk semua menu ${cat.name}`)}
          title={`Pengaturan ini berlaku untuk semua menu ${cat.name}`}
          className="h-9 rounded-lg px-1 text-[13px] text-body hover:bg-surface"
        >
          {cat.availableAfterKitchen ? 'Ya' : 'Tidak'}
        </button>
      </span>
    </div>
  )
}

function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onToggle} className={`relative h-[26px] w-11 rounded-full transition-colors duration-150 ${on ? 'bg-accent' : 'bg-dash'}`}>
      <span className={`absolute top-[3px] size-5 rounded-full bg-white transition-all duration-150 ${on ? 'left-[21px]' : 'left-[3px]'}`} />
    </button>
  )
}
