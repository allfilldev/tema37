import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/guest/GuestGate'
import { MenuClient } from './MenuClient'

export const metadata: Metadata = { title: 'Menu' }

export default function MenuPage() {
  return (
    <Suspense fallback={<Loading />}>
      <MenuClient />
    </Suspense>
  )
}
