import type { Metadata } from 'next'
import { BayarClient } from './BayarClient'

export const metadata: Metadata = { title: 'Bayar ronde' }

export default async function BayarPage({ params }: { params: Promise<{ rondeId: string }> }) {
  const { rondeId } = await params
  return <BayarClient roundId={rondeId} />
}
