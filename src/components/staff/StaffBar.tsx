'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/Icon'
import { clock } from '@/components/ui/labels'
import { Logo } from '@/components/ui/Logo'
import { logout, ROLE_LABEL, ROLE_TABS, type StaffSession } from '@/lib/auth'
import { dotTime, hoursInfo } from '@/lib/hours'
import { latestPayment } from '@/lib/mock/api'
import { useDB } from '@/lib/mock/store'
import { useNow } from '@/lib/session'

const TABS = { dapur: 'Dapur', kasir: 'Kasir', admin: 'Admin' } as const

/** Bar atas staf (StafBar): tab sesuai peran + badge, status buka, jam, nama. */
export function StaffBar({ staff }: { staff: StaffSession }) {
  const db = useDB()
  const now = useNow(15_000)
  const pathname = usePathname()
  const router = useRouter()
  const active = pathname.split('/')[2]

  const newTickets = db?.rounds.filter((r) => r.status === 'DIBAYAR').length ?? 0
  const cashWaiting = db?.rounds.filter((r) => r.status === 'MENUNGGU_BAYAR').filter((r) => {
    const p = latestPayment(db, r.id)
    return p?.method === 'CASH' && p.status === 'PENDING'
  }).length ?? 0
  const calls = db?.calls.filter((c) => !c.doneAt).length ?? 0
  const badge = { dapur: newTickets, kasir: cashWaiting + calls, admin: 0 }

  const info = db ? hoursInfo(db.setting.hours, now) : null
  const status = !info
    ? ''
    : info.state === 'BUKA'
      ? `Buka · dapur s.d. ${dotTime(info.today!.kitchenClose)}`
      : info.state === 'DAPUR_TUTUP'
        ? `Dapur tutup · buka s.d. ${dotTime(info.today!.close)}`
        : 'Tutup'

  return (
    <header className="on-dark no-print sticky top-0 z-40 flex h-16 items-center gap-7 bg-ink px-6 text-white">
      <div className="flex items-center gap-2.5">
        <Logo tone="dark" />
        <span className="text-[13px] text-on-dark">Staf</span>
      </div>
      <nav aria-label="Area staf" className="flex gap-1">
        {ROLE_TABS[staff.role].map((t) => (
          <Link
            key={t}
            href={t === 'admin' ? '/staf/admin/menu' : `/staf/${t}`}
            aria-current={active === t ? 'page' : undefined}
            className={`flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-bold ${active === t ? 'bg-ink-3 text-accent-dark' : 'text-on-dark-2'}`}
          >
            {TABS[t]}
            {badge[t] > 0 && (
              <span className="min-w-5 rounded-full bg-accent px-1.5 text-center text-[11px] leading-5 text-white" aria-label={`${badge[t]} perlu ditangani`}>
                {badge[t]}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-4 text-[13px] text-on-dark">
        <span className="hidden items-center gap-1.5 lg:flex">
          <span aria-hidden="true" className={`size-2 rounded-full ${info?.state === 'TUTUP' ? 'bg-hot' : 'bg-open-light'}`} />
          {status}
        </span>
        <span className="font-bold text-white">{clock(now)}</span>
        <span>
          {staff.name === ROLE_LABEL[staff.role] ? staff.name : `${staff.name} · ${ROLE_LABEL[staff.role]}`}
        </span>
        <button
          type="button"
          onClick={() => {
            logout()
            router.replace('/staf/masuk')
          }}
          aria-label="Keluar"
          title="Keluar"
          className="flex size-10 items-center justify-center rounded-xl hover:bg-ink-3"
        >
          <Icon name="logout" size={18} />
        </button>
      </div>
    </header>
  )
}
