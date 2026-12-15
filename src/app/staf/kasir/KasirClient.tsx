'use client'

import { useState } from 'react'
import { clock, itemsSummary, PAY_LABEL, StatusChip } from '@/components/ui/labels'
import { Sheet } from '@/components/ui/Sheet'
import { toast } from '@/components/ui/Toast'
import { cancelCash, closeTable, confirmCash, finishCall, latestPayment } from '@/lib/mock/api'
import { useDB } from '@/lib/mock/store'
import { rupiah } from '@/lib/rupiah'
import { useNow } from '@/lib/session'
import { staffAction } from '@/lib/staff-actions'
import { tableView, todaySummary, type TableView } from '@/lib/tables'

/** Kasir (SKasir): peta 20 meja, tunai menunggu, panggilan, ringkasan hari ini. */
export function KasirClient() {
  const db = useDB()
  const now = useNow(15_000)
  const [openTable, setOpenTable] = useState<number | null>(null)
  if (!db) return null

  const views = db.tables.map((t) => tableView(db, t, now))
  const active = views.filter((v) => v.state !== 'KOSONG').length
  const cash = views.flatMap((v) => v.cashPending.map((p) => ({ p, v, r: v.rounds.find((r) => r.id === p.roundId)! })))
  const calls = db.calls.filter((c) => !c.doneAt).sort((a, b) => a.createdAt - b.createdAt)
  const sum = todaySummary(db, now)
  const detail = openTable !== null ? views.find((v) => v.table.id === openTable) : undefined
  const ago = (t: number) => {
    const m = Math.floor((now - t) / 60_000)
    return m < 1 ? 'baru saja' : `${m} mnt lalu`
  }

  return (
    <main className="flex flex-col gap-4 px-6 pb-8 pt-4 lg:flex-row">
      <section className="flex min-w-0 flex-1 flex-col gap-3" aria-label="Peta meja">
        <div className="flex h-9 items-center justify-between">
          <h2 className="text-[17px] font-extrabold">
            Meja <span className="font-semibold text-muted">· {active} aktif dari {views.length}</span>
          </h2>
          <div className="flex gap-3.5 text-xs text-body" aria-hidden="true">
            <Legend cls="border-[1.5px] border-ink bg-white" t="Aktif" />
            <Legend cls="border-[1.5px] border-warn-line bg-warn-bg" t="Tunggu tunai" />
            <Legend cls="bg-accent" t="Panggil" />
          </div>
        </div>
        <div className="grid grid-cols-5 gap-2.5">
          {views.map((v) => (
            <TableCard key={v.table.id} v={v} onClick={() => setOpenTable(v.table.id)} />
          ))}
        </div>
      </section>

      <aside className="flex shrink-0 flex-col gap-3 lg:w-[400px]">
        <div className="flex flex-col gap-2.5 rounded-[18px] bg-white p-4" aria-live="polite">
          <h2 className="text-base font-extrabold">Menunggu bayar tunai</h2>
          {cash.length === 0 && <p className="text-sm text-muted">Belum ada yang bayar tunai.</p>}
          {cash.map(({ p, v, r }) => (
            <div key={p.id} className="flex flex-col gap-2 rounded-[14px] border-[1.5px] border-line p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-extrabold tracking-[.02em]">{p.cashCode}</span>
                <span className="text-lg font-extrabold">{rupiah(p.amount)}</span>
              </div>
              <p className="text-[13px] text-body">
                Meja {v.no} · {itemsSummary(r.items)} · {Math.max(0, Math.floor((now - p.createdAt) / 60_000))} mnt
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => staffAction((d, ctx) => confirmCash(d, p.id, ctx)) && toast(`${p.cashCode} lunas, masuk dapur`)}
                  className="h-[42px] flex-1 rounded-xl bg-accent text-sm font-extrabold text-white"
                >
                  Terima, kirim ke dapur
                </button>
                <button type="button" onClick={() => staffAction((d, ctx) => cancelCash(d, p.id, ctx))} className="h-[42px] rounded-xl border-[1.5px] border-line bg-white px-3.5 text-sm font-bold">
                  Batal
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1 rounded-[18px] bg-white p-4" aria-live="polite">
          <h2 className="mb-1.5 text-base font-extrabold">Panggilan pelayan</h2>
          {calls.length === 0 && <p className="text-sm text-muted">Belum ada panggilan.</p>}
          {calls.map((c) => (
            <div key={c.id} className="flex items-center gap-3 border-b border-line-soft py-2 last:border-0">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-base font-extrabold text-accent-ink">{c.tableNo}</span>
              <span className="flex-1">
                <span className="block text-[15px] font-bold">{c.note ?? c.type}</span>
                <span className="block text-xs text-muted">
                  {clock(c.createdAt)} · {ago(c.createdAt)}
                </span>
              </span>
              <button type="button" onClick={() => staffAction((d, ctx) => finishCall(d, c.id, ctx))} className="h-9 rounded-[10px] border-[1.5px] border-ink bg-white px-3 text-[13px] font-extrabold">
                Selesai
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 rounded-[18px] bg-ink p-4 text-white">
          <Stat k="Masuk hari ini" v={rupiah(sum.total)} big />
          <Stat k="Pesanan" v={`${sum.rounds} ronde`} big />
          <Stat k="QRIS" v={rupiah(sum.qris)} />
          <Stat k="Tunai" v={rupiah(sum.cash)} />
        </div>
      </aside>

      {detail && <TableSheet v={detail} db={db} onClose={() => setOpenTable(null)} />}
    </main>
  )
}

function TableCard({ v, onClick }: { v: TableView; onClick: () => void }) {
  const wait = v.state === 'TUNGGU_TUNAI'
  const on = v.state !== 'KOSONG'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Meja ${v.no}, ${wait ? 'tunggu tunai' : on ? `${v.paidRounds} ronde` : 'kosong'}${v.calls.length ? ', ada panggilan' : ''}`}
      className={`flex h-[118px] flex-col justify-between rounded-2xl p-3 text-left ${
        wait ? 'border-[1.5px] border-warn-line bg-warn-bg' : on ? 'border-[1.5px] border-ink bg-white' : 'border-[1.5px] border-dashed border-dash'
      }`}
    >
      <div className="flex w-full items-start justify-between">
        <span className={`text-[22px] font-extrabold ${on ? 'text-ink' : 'text-muted'}`}>{v.no}</span>
        {v.calls.length > 0 && <span className="rounded-full bg-accent px-2 py-[3px] text-[11px] font-extrabold text-white">Panggil</span>}
      </div>
      <div>
        <p className={`text-xs ${wait ? 'text-warn' : on ? 'text-body' : 'text-muted'}`}>{wait ? 'Tunggu tunai' : on ? `${v.paidRounds} ronde` : 'Kosong'}</p>
        <p className="text-sm font-extrabold">{wait ? rupiah(v.cashPending.reduce((a, p) => a + p.amount, 0)) : on ? rupiah(v.paidTotal) : ''}</p>
      </div>
    </button>
  )
}

function TableSheet({ v, db, onClose }: { v: TableView; db: NonNullable<ReturnType<typeof useDB>>; onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title={`Meja ${v.no}`}>
      <p className="mt-1 text-sm text-body">
        {v.session ? `Sesi sejak ${clock(v.session.openedAt)} · ${v.rounds.length} ronde · dibayar ${rupiah(v.paidTotal)}` : 'Meja ini masih kosong.'}
      </p>
      <div className="mt-3 flex flex-col">
        {v.rounds.map((r) => {
          const p = latestPayment(db, r.id)
          return (
            <div key={r.id} className="flex items-center justify-between gap-3 border-b border-line-soft py-2.5">
              <div className="min-w-0">
                <p className="text-[15px] font-extrabold">
                  Ronde {r.numberInTable} · {rupiah(r.total)}
                </p>
                <p className="truncate text-[13px] text-muted">
                  {itemsSummary(r.items)} · {p ? PAY_LABEL[p.method] : ''}
                </p>
              </div>
              <StatusChip status={r.status} />
            </div>
          )
        })}
      </div>
      {v.session && (
        <button
          type="button"
          onClick={() => {
            if (staffAction((d, ctx) => closeTable(d, v.table.id, ctx))) {
              toast(`Meja ${v.no} dikosongkan`)
              onClose()
            }
          }}
          className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl border-[1.5px] border-ink text-[15px] font-extrabold"
        >
          Tutup meja (kosongkan)
        </button>
      )}
    </Sheet>
  )
}

function Legend({ cls, t }: { cls: string; t: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-2.5 rounded-[3px] ${cls}`} />
      {t}
    </span>
  )
}

function Stat({ k, v, big }: { k: string; v: string; big?: boolean }) {
  return (
    <div>
      <p className="text-xs text-on-dark">{k}</p>
      <p className={`font-extrabold ${big ? 'text-[22px]' : 'text-base'}`}>{v}</p>
    </div>
  )
}
