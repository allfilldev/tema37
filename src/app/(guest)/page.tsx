import type { Metadata } from 'next'
import { EntryClient } from './EntryClient'

export const metadata: Metadata = { title: { absolute: 'Kuah · Duduk, pindai, pesan.' } }

export default function EntryPage() {
  return <EntryClient />
}
