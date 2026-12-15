import type { Metadata } from 'next'
import { StrukClient } from './StrukClient'

export const metadata: Metadata = { title: 'Struk' }

export default function StrukPage() {
  return <StrukClient />
}
