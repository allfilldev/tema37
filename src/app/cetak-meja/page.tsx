import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PrintTables } from '@/components/staff/PrintTables'

export const metadata: Metadata = { title: 'Cetak kartu meja', robots: { index: false, follow: false } }

/** Alias publik /cetak-meja, hanya saat mode demo (PRD 4.8). */
export default function CetakMejaPublic() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') notFound()
  return <PrintTables />
}
