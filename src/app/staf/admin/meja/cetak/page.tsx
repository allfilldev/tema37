import type { Metadata } from 'next'
import { PrintTables } from '@/components/staff/PrintTables'

export const metadata: Metadata = { title: 'Cetak kartu meja' }

export default function CetakMejaAdmin() {
  return <PrintTables />
}
