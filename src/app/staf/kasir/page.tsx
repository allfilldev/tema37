import type { Metadata } from 'next'
import { KasirClient } from './KasirClient'

export const metadata: Metadata = { title: 'Kasir' }

export default function KasirPage() {
  return <KasirClient />
}
