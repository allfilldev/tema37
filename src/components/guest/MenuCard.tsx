'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { LabelChip } from '@/components/ui/labels'
import { rupiah } from '@/lib/rupiah'
import type { MenuItem } from '@/lib/types'

type Props = {
  item: MenuItem
  /** Alasan tidak bisa dipesan; kartu redup dan harga diganti teks ini. */
  blocked: string | null
  canAdd: boolean
  onAdd: () => void
  priority?: boolean
  width?: 'grid' | 'rail'
}

/** Kartu menu: foto 140 px radius 20, label, nama, harga, tombol + (MMenu). */
export function MenuCard({ item, blocked, canAdd, onAdd, priority, width = 'grid' }: Props) {
  const [bump, setBump] = useState(0)
  const dim = blocked === 'Habis hari ini' || blocked === 'Dapur tutup'
  return (
    <div className={`relative flex flex-col ${width === 'rail' ? 'w-[158px] shrink-0 snap-start' : ''} ${dim ? 'opacity-50' : ''}`}>
      <Link href={`/menu?item=${item.slug}`} scroll={false} className="flex flex-col gap-1.5 rounded-[20px]">
        <div className="relative h-[140px] overflow-hidden rounded-[20px] bg-surface">
          <Image
            src={item.image}
            alt=""
            fill
            sizes={width === 'rail' ? '158px' : '(min-width: 768px) 200px, 50vw'}
            className="object-cover"
            priority={priority}
            loading={priority ? undefined : 'lazy'}
          />
          {item.labels[0] && <LabelChip label={item.labels[0]} className="absolute left-2.5 top-2.5" />}
        </div>
        <p className="text-sm font-bold leading-[1.3]">{item.name}</p>
        <p className="text-sm font-extrabold">{blocked && dim ? blocked : rupiah(item.price)}</p>
      </Link>
      {canAdd && !blocked && (
        <button
          type="button"
          onClick={() => {
            setBump((b) => b + 1)
            onAdd()
          }}
          aria-label={`Tambah ${item.name}`}
          className="absolute right-2 top-[96px] flex size-11 items-center justify-center rounded-full"
        >
          <span key={bump} className="flex size-9 items-center justify-center rounded-full bg-accent text-white motion-safe:animate-bump">
            <Icon name="plus" size={16} stroke={3} />
          </span>
        </button>
      )}
    </div>
  )
}
