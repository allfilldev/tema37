import type { Setting } from './types'

export type TaxSetting = Pick<Setting, 'servicePct' | 'pb1Pct' | 'serviceOn' | 'pb1On' | 'taxOrder'>
export type Totals = { subtotal: number; service: number; pb1: number; total: number }

/** Service dan PB1 per ronde, bilangan bulat rupiah (PRD bagian 6). */
export function computeTotals(subtotal: number, s: TaxSetting): Totals {
  const service = s.serviceOn ? Math.round((subtotal * s.servicePct) / 100) : 0
  const pb1Base = s.taxOrder === 'SERVICE_THEN_PB1' ? subtotal + service : subtotal
  const pb1 = s.pb1On ? Math.round((pb1Base * s.pb1Pct) / 100) : 0
  return { subtotal, service, pb1, total: subtotal + service + pb1 }
}
