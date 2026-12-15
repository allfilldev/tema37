'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ToastHost } from '@/components/ui/Toast'
import { ROLE_TABS, useStaff, type StaffSession } from '@/lib/auth'
import { StaffBar } from './StaffBar'

/** Halaman default per peran setelah masuk. */
export function homeFor(s: Pick<StaffSession, 'role'>): string {
  return s.role === 'DAPUR' ? '/staf/dapur' : '/staf/kasir'
}

/**
 * Guard staf (pengganti middleware): wajib masuk, tab sesuai peran (PRD 4.7, 11).
 * Layar < 768 px tidak didukung.
 */
export function StaffShell({ children }: { children: React.ReactNode }) {
  const staff = useStaff()
  const pathname = usePathname()
  const router = useRouter()
  const isLogin = pathname === '/staf/masuk' || pathname === '/staf'
  const tab = pathname.split('/')[2] as 'dapur' | 'kasir' | 'admin' | undefined

  useEffect(() => {
    if (staff === null && !isLogin) router.replace(`/staf/masuk?next=${encodeURIComponent(pathname)}`)
  }, [staff, isLogin, pathname, router])

  return (
    <div className="min-h-dvh bg-surface">
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-ink px-8 text-center text-white md:hidden">
        <p className="text-2xl font-extrabold">Buka di tablet atau laptop</p>
        <p className="text-sm text-on-dark">Layar HP terlalu sempit untuk layar staf. Pakai tablet atau laptop, ya.</p>
      </div>
      <div className="hidden md:block">
        {isLogin ? (
          children
        ) : !staff ? (
          <div className="min-h-dvh bg-ink" aria-busy="true" />
        ) : tab && !ROLE_TABS[staff.role].includes(tab) ? (
          <>
            <StaffBar staff={staff} />
            <div className="mx-auto mt-20 flex max-w-md flex-col items-center gap-3 rounded-[28px] bg-white p-8 text-center">
              <p className="text-xl font-extrabold">Halaman ini bukan untuk peranmu</p>
              <p className="text-sm text-body">Maaf, {staff.name}, halaman ini khusus untuk peran lain. Kembali ke layar saya lewat tombol di bawah.</p>
              <Link href={homeFor(staff)} className="mt-2 flex h-11 items-center rounded-xl bg-accent px-4 text-sm font-extrabold text-white">
                Kembali ke layar saya
              </Link>
            </div>
          </>
        ) : (
          <>
            <StaffBar staff={staff} />
            {children}
          </>
        )}
      </div>
      <ToastHost className="bottom-6" />
    </div>
  )
}
