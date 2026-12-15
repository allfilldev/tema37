'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { homeFor } from '@/components/staff/StaffShell'
import { Logo } from '@/components/ui/Logo'
import { login, ROLE_LABEL, ROLE_TABS, useStaff } from '@/lib/auth'
import { DEMO_MODE } from '@/lib/demo'
import { DEMO_PIN } from '@/lib/mock/seed'
import { useDB } from '@/lib/mock/store'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Hapus']

/** Masuk staf (SLogin): pilih nama, ketik PIN 6 angka. */
export function LoginClient() {
  const db = useDB()
  const staff = useStaff()
  const router = useRouter()
  const people = db?.staff.filter((s) => s.active) ?? []
  const [who, setWho] = useState<number | null>(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const selected = who ?? people[0]?.id ?? null

  const go = (role: Parameters<typeof homeFor>[0]['role']) => {
    const next = new URLSearchParams(window.location.search).get('next')
    const tab = next?.split('/')[2] as 'dapur' | 'kasir' | 'admin' | undefined
    router.replace(next && next.startsWith('/staf/') && tab && ROLE_TABS[role].includes(tab) ? next : homeFor({ role }))
  }

  useEffect(() => {
    if (staff) go(staff.role)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff])

  const press = (k: string) => {
    if (k === 'Hapus') return setPin((p) => p.slice(0, -1))
    if (!/^\d$/.test(k) || pin.length >= 6) return
    const next = pin + k
    setPin(next)
    if (next.length === 6 && selected !== null) {
      const res = login(selected, next)
      if (!res.ok) {
        setError(res.error)
        setPin('')
      }
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      if (e.key === 'Backspace') press('Hapus')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink p-6">
      <div className="flex w-[400px] flex-col gap-4 rounded-[28px] bg-white p-8">
        <div className="flex items-center gap-2.5">
          <Logo withName={false} />
          <span className="text-lg font-extrabold">Kuah · Staf</span>
        </div>
        <div>
          <h1 className="text-[26px] font-extrabold">Masuk</h1>
          <p className="mt-1 text-sm text-body">Pilih nama, lalu ketik PIN 6 angka.</p>
        </div>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">Nama staf</legend>
          {people.map((p) => (
            <label
              key={p.id}
              className={`flex h-10 cursor-pointer items-center rounded-full px-3.5 text-sm font-bold has-[:focus-visible]:outline has-[:focus-visible]:outline-[2.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                selected === p.id ? 'bg-accent text-white' : 'bg-surface'
              }`}
            >
              <input
                type="radio"
                name="staf"
                checked={selected === p.id}
                onChange={() => {
                  setWho(p.id)
                  setPin('')
                  setError(null)
                }}
                className="peer-input"
              />
              {p.name === ROLE_LABEL[p.role] ? p.name : `${p.name} · ${ROLE_LABEL[p.role]}`}
            </label>
          ))}
        </fieldset>
        <div className="flex justify-center gap-2" role="status" aria-label={`${pin.length} dari 6 angka`}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`size-3.5 rounded-full ${i < pin.length ? 'bg-ink' : 'border-2 border-dash'}`} />
          ))}
        </div>
        {error && (
          <p role="alert" className="text-center text-sm font-semibold text-hot">
            {error}
          </p>
        )}
        <div className="grid grid-cols-3 gap-2">
          {KEYS.map((k, i) =>
            k ? (
              <button key={i} type="button" onClick={() => press(k)} className={`h-[52px] rounded-[14px] bg-surface font-bold ${k === 'Hapus' ? 'text-base' : 'text-xl'}`}>
                {k}
              </button>
            ) : (
              <span key={i} />
            ),
          )}
        </div>
        {DEMO_MODE && <p className="text-center text-[13px] text-muted">PIN demo untuk semua staf: <b className="text-ink">{DEMO_PIN}</b></p>}
      </div>
    </main>
  )
}
