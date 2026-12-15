import type { Metadata } from 'next'
import { BerhasilClient } from './BerhasilClient'

export const metadata: Metadata = { title: 'Pembayaran berhasil' }

export default async function BerhasilPage({ params }: { params: Promise<{ rondeId: string }> }) {
  const { rondeId } = await params
  return <BerhasilClient roundId={rondeId} />
}
