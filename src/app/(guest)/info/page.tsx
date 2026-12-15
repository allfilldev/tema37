import type { Metadata } from 'next'
import { InfoClient } from './InfoClient'

export const metadata: Metadata = { title: 'Info kedai' }

export default function InfoPage() {
  return <InfoClient />
}
