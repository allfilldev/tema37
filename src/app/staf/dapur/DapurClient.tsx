'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { optionSummary, PAY_LABEL } from '@/components/ui/labels'
import { useStaff } from '@/lib/auth'
import { isLate, KITCHEN_COLUMNS, minutesWaiting, ticketsByColumn } from '@/lib/kitchen'
import { advanceRound, latestPayment } from '@/lib/mock/api'
import { useDB } from '@/lib/mock/store'
import { ADVANCE_LABEL, prevStatus } from '@/lib/order-status'
import { useNow } from '@/lib/session'
import { staffAction } from '@/lib/staff-actions'
import type { KuahDB, Round, RoundStatus } from '@/lib/types'

const TONE: Record<string, { edge: string; btn: string; hint: string }> = {
  DIBAYAR: { edge: 'border-t-accent', btn: 'bg-accent text-white', hint: 'Urut dari yang paling lama' },
  DIMASAK: { edge: 'border-t-accent-dark', btn: 'bg-ink text-white', hint: 'Ketuk saat siap diantar' },
  SIAP: { edge: 'border-t-open', btn: 'bg-ok-bg text-ok', hint: 'Pelayan ambil di pass' },
}

const SOUND_KEY = 'kuah-dapur-bunyi'

/** Dapur (SDapur): tiga kolom, hanya ronde lunas, menit tunggu merah ≥ 12. */
export function DapurClient() {
  const db = useDB()
  const staff = useStaff()
  const now = useNow(15_000)
  const [sound, setSound] = useState(true)
  const seen = useRef<Set<string> | null>(null)

  useEffect(() => setSound(localStorage.getItem(SOUND_KEY) !== '0'), [])

  const fresh = db?.rounds.filter((r) => r.status === 'DIBAYAR').map((r) => r.id) ?? []
  const freshKey = fresh.join(',')
  useEffect(() => {
    if (!db) return
    const ids = new Set(freshKey ? freshKey.split(',') : [])
    if (seen.current && sound && [...ids].some((id) => !seen.current!.has(id))) beep()
    seen.current = ids
  }, [freshKey, sound, db])

  if (!db) return null
  const cols = ticketsByColumn(db.rounds)

  return (
    <main className="px-6 pb-8 pt-4">
      <div className="mb-2 flex justify-end">
        <button
          type="button"
          aria-pressed={sound}
          onClick={() => {
            localStorage.setItem(SOUND_KEY, sound ? '0' : '1')
            setSound(!sound)
          }}
          className="flex h-9 items-center gap-2 rounded-xl px-3 text-[13px] font-bold text-body hover:bg-white"
        >
          <Icon name={sound ? 'sound' : 'mute'} size={18} />
          Bunyi tiket baru {sound ? 'nyala' : 'mati'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3" aria-live="polite">
        {KITCHEN_COLUMNS.map((c, ci) => (
          <section key={c.status} className={`flex flex-col gap-2.5 ${ci === 2 ? 'col-span-2 lg:col-span-1' : ''}`}>
            <div className="flex h-9 items-center justify-between">
              <h2 className="text-[17px] font-extrabold">
                {c.title} <span className="font-semibold text-muted">· {cols[c.status].length}</span>
              </h2>
              <span className="text-xs text-body">{TONE[c.status].hint}</span>
            </div>
            <div className={`flex flex-col gap-2.5 ${ci === 2 ? 'md:grid md:grid-cols-2 lg:flex' : ''}`}>
              {cols[c.status].map((r) => (
                <Ticket key={r.id} db={db} round={r} now={now} canBack={staff?.role === 'PEMILIK'} />
              ))}
              {cols[c.status].length === 0 && <p className="rounded-[18px] border-[1.5px] border-dashed border-dash p-5 text-center text-sm text-muted">Belum ada tiket</p>}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}

function Ticket({ db, round, now, canBack }: { db: KuahDB; round: Round; now: number; canBack: boolean }) {
  const tone = TONE[round.status]
  const mins = minutesWaiting(round, now)
  const pay = latestPayment(db, round.id)
  const sessionRounds = db.rounds.filter((r) => r.sessionId === round.sessionId).sort((a, b) => a.createdAt - b.createdAt)
  const otherHp = sessionRounds[0] && sessionRounds[0].deviceId !== round.deviceId
  return (
    <article className={`flex flex-col gap-2 rounded-[18px] border-t-[5px] bg-white px-4 py-3.5 motion-safe:animate-ticket ${tone.edge}`}>
      <div className="flex items-baseline justify-between">
        <p className="text-xl font-extrabold">
          Meja {round.tableNo}{' '}
          <span className="text-sm font-semibold text-body">
            · Ronde {round.numberInTable}
            {otherHp ? ' · dari HP lain' : ''}
          </span>
        </p>
        <span className={`text-[13px] font-extrabold ${isLate(round, now) ? 'text-hot' : 'text-body'}`}>
          {mins} mnt{isLate(round, now) ? ' · lama' : ''}
        </span>
      </div>
      {round.items.map((i, idx) => {
        const c = optionSummary(i.options, i.note)
        return (
          <div key={idx}>
            <p className="text-base font-bold">
              <span className="text-accent-ink">{i.qty}×</span> {i.nameSnapshot}
            </p>
            {c && <p className="ml-[22px] mt-px text-[13px] text-body">{c}</p>}
          </div>
        )
      })}
      <div className="mt-0.5 flex items-center justify-between gap-2">
        <span className="text-xs text-muted">Lunas · {pay ? (pay.method === 'CASH' ? 'Tunai' : PAY_LABEL[pay.method]) : 'QRIS'}</span>
        <div className="flex items-center gap-1">
          {canBack && prevStatus(round.status) && (
            <button
              type="button"
              onClick={() => staffAction((d, ctx) => advanceRound(d, round.id, ctx, true))}
              className="h-10 rounded-xl px-2.5 text-xs font-bold text-muted hover:bg-surface"
              title="Salah tekan? Kembalikan satu langkah"
            >
              ↶ Kembalikan
            </button>
          )}
          <button
            type="button"
            onClick={() => staffAction((d, ctx) => advanceRound(d, round.id, ctx))}
            className={`h-10 rounded-xl px-4 text-sm font-extrabold ${tone.btn}`}
          >
            {ADVANCE_LABEL[round.status as RoundStatus]}
          </button>
        </div>
      </div>
    </article>
  )
}

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = 880
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5)
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.5)
    o.onended = () => ctx.close()
  } catch {
    /* browser menolak audio sebelum ada interaksi */
  }
}
