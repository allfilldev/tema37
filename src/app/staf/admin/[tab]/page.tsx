import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminClient } from './AdminClient'
import { ADMIN_TABS } from './tabs'

export const metadata: Metadata = { title: 'Admin' }

export default async function AdminPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params
  if (!ADMIN_TABS.some((t) => t.id === tab)) notFound()
  return <AdminClient tab={tab} />
}
