import type { Metadata } from 'next'
import { PesananClient } from './PesananClient'

export const metadata: Metadata = { title: 'Pesanan' }

export default function PesananPage() {
  return <PesananClient />
}
