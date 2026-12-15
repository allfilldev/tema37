'use client'

import Link from 'next/link'
import { Icon, type IconName } from '@/components/ui/Icon'

type Tab = 'menu' | 'tagihan' | 'panggil' | 'none'
type Right = { label: string; sub?: string; href?: string; onClick?: () => void; tone?: 'accent' | 'light'; bumpKey?: number }

const NAV: { id: Tab; label: string; href: string; icon: IconName }[] = [
  { id: 'menu', label: 'Menu', href: '/menu', icon: 'menu' },
  { id: 'tagihan', label: 'Tagihan', href: '/tagihan', icon: 'bill' },
  { id: 'panggil', label: 'Panggil', href: '/panggil', icon: 'bell' },
]

/** Nav melayang (Dock.dc.html): Menu, Tagihan, Panggil, dan tombol kanan kontekstual. */
export function Dock({ active, right, hideNav }: { active: Tab; right?: Right | null; hideNav?: boolean }) {
  const rightCls = `ml-1.5 flex h-[50px] min-w-0 flex-1 flex-col justify-center rounded-2xl px-4 ${
    right?.tone === 'light' ? 'bg-white text-ink' : 'bg-accent text-white'
  }`
  const rightBody = right && (
    <>
      {right.sub && <span className="truncate text-[11px] font-semibold">{right.sub}</span>}
      <span key={right.bumpKey} className="whitespace-nowrap text-[15px] font-extrabold motion-safe:animate-bump">
        {right.label}
      </span>
    </>
  )
  return (
    <>
      <div aria-hidden="true" className="h-24" />
      <nav
        aria-label="Navigasi"
        className="on-dark fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-40 flex h-[66px] w-[calc(100%-24px)] max-w-[406px] -translate-x-1/2 items-center gap-0.5 rounded-[22px] bg-ink px-2"
      >
        {!hideNav &&
          NAV.map((n) => (
            <Link
              key={n.id}
              href={n.href}
              aria-current={n.id === active ? 'page' : undefined}
              className={`flex h-[50px] ${right ? 'w-[58px] shrink-0' : 'min-w-0 flex-1'} flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold ${
                n.id === active ? 'bg-ink-3 text-accent-dark' : 'text-on-dark'
              }`}
            >
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        {right &&
          (right.href ? (
            <Link href={right.href} className={rightCls}>
              {rightBody}
            </Link>
          ) : (
            <button type="button" onClick={right.onClick} className={`${rightCls} text-left`}>
              {rightBody}
            </button>
          ))}
      </nav>
    </>
  )
}
