'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ClosedScreen } from '@/components/guest/ClosedScreen'
import { DetailSheet } from '@/components/guest/DetailSheet'
import { Dock } from '@/components/guest/Dock'
import { Loading } from '@/components/guest/GuestGate'
import { InvalidTable } from '@/components/guest/InvalidTable'
import { MenuCard } from '@/components/guest/MenuCard'
import { WelcomeSheet } from '@/components/guest/WelcomeSheet'
import { Icon } from '@/components/ui/Icon'
import { Logo } from '@/components/ui/Logo'
import { toast } from '@/components/ui/Toast'
import { useCart } from '@/lib/cart'
import { addLine, replaceLine } from '@/lib/cart-core'
import { nextRoundNumber, viewCart } from '@/lib/cart-view'
import { useOpenOverride } from '@/lib/demo'
import { dotTime } from '@/lib/hours'
import { orderBlockReason } from '@/lib/mock/api'
import { defaultOptionIds } from '@/lib/pricing'
import { rupiah } from '@/lib/rupiah'
import { useGuest, useHours } from '@/lib/session'
import type { Category, MenuItem } from '@/lib/types'

const REK = 'rekomendasi'

export function MenuClient() {
  const g = useGuest()
  const override = useOpenOverride()
  const hours = useHours(g?.db ?? null, override)
  const params = useSearchParams()
  const router = useRouter()
  const [browseClosed, setBrowseClosed] = useState(false)
  const [query, setQuery] = useState('')
  const [welcome, setWelcome] = useState(false)
  const [bump, setBump] = useState(0)
  const [cart, updateCart] = useCart(g?.session?.id)

  const lihat = params.get('lihat') === '1'
  const slug = params.get('item')
  const editKey = params.get('edit')
  const sessionId = g?.session?.id

  useEffect(() => {
    if (!sessionId || lihat) return
    if (!localStorage.getItem(`kuah-sambut-${sessionId}`)) setWelcome(true)
  }, [sessionId, lihat])

  if (!g || !hours) return <Loading />
  if (!g.session && !lihat) return <InvalidTable />

  const { db } = g
  const state = hours.state
  if (state === 'TUTUP' && !browseClosed && !lihat) {
    return <ClosedScreen tableNo={g.tableNo} info={hours} hours={db.setting.hours} onBrowse={() => setBrowseClosed(true)} />
  }

  const canOrder = !!g.session && !lihat && state !== 'TUTUP'
  const blockedFor = (item: MenuItem) => (canOrder ? orderBlockReason(db, item.id, state) : !item.isAvailable ? 'Habis hari ini' : null)
  const detailBlocked = (item: MenuItem) =>
    blockedFor(item) ?? (!g.session || lihat ? 'Pindai QR di meja untuk memesan' : state === 'TUTUP' ? 'Kedai lagi tutup' : null)

  const roundNo = g.session ? nextRoundNumber(db, g.session.id) : 1
  const cartView = viewCart(db, cart, state)
  const detailItem = slug ? db.items.find((i) => i.slug === slug) : undefined
  const editing = editKey ? cart.find((l) => l.key === editKey) : undefined

  const closeDetail = () => {
    if (editKey) router.push('/pesanan')
    else router.replace(lihat ? '/menu?lihat=1' : '/menu', { scroll: false })
  }

  const quickAdd = (item: MenuItem) => {
    updateCart((c) => addLine(c, { itemId: item.id, qty: 1, optionIds: defaultOptionIds(item, db.optionGroups) }))
    setBump((b) => b + 1)
    toast(`${item.name} masuk ronde ${roundNo}`)
  }

  const today = hours.today
  const after = db.categories.filter((c) => c.availableAfterKitchen).map((c) => c.name.toLowerCase())

  return (
    <main className="pb-2">
      <header className="flex items-center justify-between px-5 pt-3.5">
        <Logo />
        <Link href="/info" aria-label="Info kedai" className="flex size-11 items-center justify-center rounded-full bg-surface">
          <Icon name="info" size={18} />
        </Link>
      </header>
      <div className="flex flex-col gap-1 px-5 pt-2.5">
        <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.02em]">{g.tableNo !== undefined && !lihat ? `Meja ${g.tableNo}` : 'Menu Kuah'}</h1>
        <p className="text-[15px] text-body">{canOrder ? 'Duduk, pindai, pesan. Bayar tiap ronde dari HP.' : 'Lihat-lihat dulu. Pindai QR di meja untuk memesan.'}</p>
        {state === 'BUKA' && today && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
            <span className="size-2 rounded-full bg-open" aria-hidden="true" />
            Buka sampai {dotTime(today.close)} · dapur sampai {dotTime(today.kitchenClose)}
          </p>
        )}
        {state === 'TUTUP' && <p className="mt-1.5 text-[13px] font-semibold text-hot">Kedai lagi tutup. Menu bisa dilihat, tapi belum bisa dipesan.</p>}
      </div>
      {state === 'DAPUR_TUTUP' && (
        <div className="mx-5 mt-3 flex flex-col gap-0.5 rounded-[18px] bg-ink px-4 py-3.5 text-white">
          <span className="text-[15px] font-extrabold">Dapur sudah tutup, {after.join(' dan ') || 'minuman'} masih bisa.</span>
          <span className="text-[13px] text-on-dark-2">
            Pesan {after.join(' dan ') || 'minuman'} sampai {today ? dotTime(today.close) : 'tutup'}. Makanan besok lagi, ya.
          </span>
        </div>
      )}

      <label className="mx-5 mt-3.5 flex h-12 items-center gap-2.5 rounded-[14px] bg-surface px-3.5 focus-within:outline focus-within:outline-[2.5px] focus-within:outline-accent">
        <Icon name="search" size={18} className="text-body" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Lagi pengin apa?"
          aria-label="Cari menu"
          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
        />
      </label>

      <MenuBody
        items={db.items}
        categories={db.categories}
        query={query}
        kitchenClosed={state === 'DAPUR_TUTUP'}
        blockedFor={blockedFor}
        canOrder={canOrder}
        onAdd={quickAdd}
      />

      <p className="mx-5 mt-7 text-center text-xs leading-normal text-muted">
        Harga belum termasuk service {db.setting.servicePct}% dan PB1 {db.setting.pb1Pct}%, dihitung saat bayar.
      </p>

      <Dock
        active="menu"
        right={
          canOrder && cartView.count > 0
            ? { sub: `Pesanan · ${cartView.count} item`, label: `${rupiah(cartView.subtotal)} ›`, href: '/pesanan', bumpKey: bump }
            : null
        }
      />

      {detailItem && (
        <DetailSheet
          key={`${detailItem.id}-${editKey ?? ''}`}
          item={detailItem}
          groups={db.optionGroups}
          editing={editing}
          blocked={detailBlocked(detailItem)}
          onClose={closeDetail}
          onSubmit={(line) => {
            updateCart((c) => (editing ? replaceLine(c, editing.key, line) : addLine(c, line)))
            setBump((b) => b + 1)
            if (editing) {
              router.push('/pesanan')
            } else {
              toast(`${detailItem.name} masuk ronde ${roundNo}`)
              closeDetail()
            }
          }}
        />
      )}

      {g.session && g.tableNo !== undefined && (
        <WelcomeSheet
          open={welcome}
          tableNo={g.tableNo}
          hoursText={today ? `Buka sampai ${dotTime(today.close)} · dapur ${dotTime(today.kitchenClose)}` : 'Hari ini tutup'}
          onClose={() => {
            localStorage.setItem(`kuah-sambut-${g.session!.id}`, '1')
            setWelcome(false)
          }}
        />
      )}
    </main>
  )
}

type BodyProps = {
  items: MenuItem[]
  categories: Category[]
  query: string
  kitchenClosed: boolean
  blockedFor: (i: MenuItem) => string | null
  canOrder: boolean
  onAdd: (i: MenuItem) => void
}

/** Tab kategori menempel + Rekomendasi + Penawaran + grid per kategori, atau hasil pencarian. */
function MenuBody({ items, categories, query, kitchenClosed, blockedFor, canOrder, onAdd }: BodyProps) {
  const sections = useMemo(() => {
    const cats = [...categories].sort((a, b) => (kitchenClosed ? Number(b.availableAfterKitchen) - Number(a.availableAfterKitchen) : 0) || a.sort - b.sort)
    return cats
      .map((c) => ({ id: c.slug, title: c.name, items: items.filter((i) => i.categoryId === c.id && !i.isFeatured).sort((a, b) => a.sort - b.sort) }))
      .filter((s) => s.items.length)
  }, [categories, items, kitchenClosed])
  const rek = kitchenClosed ? [] : items.filter((i) => i.isRecommended)
  const featured = kitchenClosed ? undefined : items.find((i) => i.isFeatured)
  const tabs = [...(rek.length ? [{ id: REK, title: 'Rekomendasi' }] : []), ...sections.map((s) => ({ id: s.id, title: s.title }))]

  const [active, setActive] = useState(tabs[0]?.id)
  const tabBar = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState({ left: 0, width: 0, animate: false })
  const clicking = useRef(false)

  useEffect(() => {
    const els = tabs.map((t) => document.getElementById(`sec-${t.id}`)).filter((e): e is HTMLElement => !!e)
    const io = new IntersectionObserver(
      (entries) => {
        if (clicking.current) return
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (vis) setActive(vis.target.id.slice(4))
      },
      { rootMargin: '-64px 0px -60% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs.map((t) => t.id).join(',')])

  useEffect(() => {
    const btn = tabBar.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`)
    if (!btn || !tabBar.current) return
    setBar((b) => ({ left: btn.offsetLeft, width: btn.offsetWidth, animate: b.width > 0 }))
    tabBar.current.scrollTo({ left: btn.offsetLeft - 20, behavior: 'smooth' })
  }, [active])

  const q = query.trim().toLowerCase()
  if (q) {
    const found = items.filter((i) => `${i.name} ${i.description}`.toLowerCase().includes(q))
    return (
      <section className="px-5 pt-5" aria-live="polite">
        <h2 className="mb-3 text-lg font-extrabold">{found.length ? `${found.length} menu cocok` : 'Belum ketemu. Coba kata lain.'}</h2>
        <Grid items={found} blockedFor={blockedFor} canOrder={canOrder} onAdd={onAdd} />
      </section>
    )
  }

  const jump = (id: string) => {
    setActive(id)
    clicking.current = true
    document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => (clicking.current = false), 700)
  }

  let n = 0
  return (
    <>
      <nav aria-label="Kategori" className="sticky top-0 z-30 mt-3 border-b border-line-soft bg-white">
        <div ref={tabBar} className="no-scrollbar relative flex gap-[22px] overflow-x-auto px-5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              data-tab={t.id}
              onClick={() => jump(t.id)}
              aria-current={t.id === active ? 'true' : undefined}
              className={`shrink-0 pb-[11px] pt-2.5 text-[15px] ${t.id === active ? 'font-extrabold text-ink' : 'font-semibold text-muted'}`}
            >
              {t.title}
            </button>
          ))}
          <span aria-hidden="true" className={`absolute bottom-0 h-[3px] rounded-full bg-accent ${bar.animate ? 'transition-all duration-[180ms]' : ''}`} style={{ left: bar.left, width: bar.width }} />
        </div>
      </nav>

      {rek.length > 0 && (
        <section id={`sec-${REK}`} className="scroll-mt-14 pt-[18px]">
          <h2 className="mb-3 px-5 text-lg font-extrabold">Rekomendasi</h2>
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5">
            {rek.map((i) => (
              <MenuCard key={i.id} item={i} width="rail" blocked={blockedFor(i)} canAdd={canOrder} onAdd={() => onAdd(i)} priority={n++ < 4} />
            ))}
          </div>
        </section>
      )}

      {featured && (
        <Link href={`/menu?item=${featured.slug}`} scroll={false} className="mx-5 mt-[22px] flex items-center gap-3.5 rounded-[20px] bg-ink p-4 text-white">
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-xs font-bold text-accent-dark">Penawaran</span>
            <span className="text-[17px] font-extrabold">{featured.name}</span>
            <span className="text-[13px] leading-[1.4] text-on-dark-2">{featured.description.replace(/\.$/, '')}</span>
            <span className="mt-0.5 text-[15px] font-extrabold">
              {rupiah(featured.price)}{' '}
              {featured.compareAtPrice && <s className="text-[13px] font-medium text-on-dark">{rupiah(featured.compareAtPrice)}</s>}
            </span>
          </div>
          <Image src={featured.imageCut ?? featured.image} alt="" width={192} height={192} className="size-24 shrink-0 object-contain" />
        </Link>
      )}

      {sections.map((s) => (
        <section key={s.id} id={`sec-${s.id}`} className="scroll-mt-14 px-5 pt-[26px]">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-extrabold">{s.title}</h2>
            <span className="text-[13px] text-muted">{s.items.length} menu</span>
          </div>
          <Grid items={s.items} blockedFor={blockedFor} canOrder={canOrder} onAdd={onAdd} priorityFrom={rek.length ? 99 : n} />
        </section>
      ))}
    </>
  )
}

function Grid({ items, blockedFor, canOrder, onAdd, priorityFrom = 99 }: Omit<BodyProps, 'categories' | 'query' | 'kitchenClosed'> & { priorityFrom?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      {items.map((i, idx) => (
        <MenuCard key={i.id} item={i} blocked={blockedFor(i)} canAdd={canOrder} onAdd={() => onAdd(i)} priority={priorityFrom + idx < 4} />
      ))}
    </div>
  )
}
