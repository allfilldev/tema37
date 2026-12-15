import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Loading } from '@/components/guest/GuestGate'
import { PanggilClient } from './PanggilClient'

export const metadata: Metadata = { title: 'Panggil pelayan' }

export default function PanggilPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PanggilClient />
    </Suspense>
  )
}
