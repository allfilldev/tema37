import { randomId } from '../id'
import type { PaymentProvider } from './provider'

/** Simulasi QRIS: string QR acak, tidak ada uang sungguhan. Lunas lewat tombol "Simulasikan bayar". */
export const demoProvider: PaymentProvider = {
  name: 'demo',
  createQris({ orderId, amount, expiryMinutes, now }) {
    const ref = `DEMO-${randomId(10).toUpperCase()}`
    return {
      providerRef: ref,
      qrString: `00020101021226590014ID.CO.KUAH.DEMO0118${ref}5204581253033605405${amount}5802ID5904KUAH6008SEMARANG62${orderId}`,
      expiresAt: now + expiryMinutes * 60_000,
    }
  },
}
