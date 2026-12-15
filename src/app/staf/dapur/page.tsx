import type { Metadata } from 'next'
import { DapurClient } from './DapurClient'

export const metadata: Metadata = { title: 'Dapur' }

export default function DapurPage() {
  return <DapurClient />
}
