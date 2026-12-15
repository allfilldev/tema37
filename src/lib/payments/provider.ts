/**
 * Kontrak gateway pembayaran (PRD 3.1). Build ini hanya memakai DemoProvider;
 * MidtransProvider atau XenditProvider bisa ditambah nanti dengan bentuk yang sama.
 */
export type QrisCharge = { providerRef: string; qrString: string; expiresAt: number }

export interface PaymentProvider {
  readonly name: string
  createQris(input: { orderId: string; amount: number; expiryMinutes: number; now: number }): QrisCharge
}
