import type { Metadata } from 'next'
import { TagihanClient } from './TagihanClient'

export const metadata: Metadata = { title: 'Tagihan' }

export default function TagihanPage() {
  return <TagihanClient />
}
