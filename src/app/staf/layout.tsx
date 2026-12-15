import type { Metadata } from 'next'
import { StaffShell } from '@/components/staff/StaffShell'

export const metadata: Metadata = { title: { default: 'Staf', template: 'Kuah Staf · %s' } }

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <StaffShell>{children}</StaffShell>
}
