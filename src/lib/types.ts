/**
 * Tipe data Kuah. Mengikuti skema Prisma di PRD bagian 7.1, disimpan di localStorage (mode mock).
 * Semua waktu dalam milidetik epoch.
 */

export type RoundStatus = 'MENUNGGU_BAYAR' | 'DIBAYAR' | 'DIMASAK' | 'SIAP' | 'DIANTAR' | 'DIBATALKAN'
export type PayMethod = 'QRIS' | 'CASH'
export type PayStatus = 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'CANCELLED' | 'MISMATCH'
export type StaffRole = 'DAPUR' | 'KASIR' | 'PEMILIK'
export type TaxOrder = 'SERVICE_THEN_PB1' | 'BOTH_ON_SUBTOTAL'
export type Label = 'FAVORIT' | 'PEDAS' | 'BARU' | 'VEGETARIAN'

export type Category = {
  id: number
  slug: string
  name: string
  sort: number
  availableAfterKitchen: boolean
}

export type ItemOptionGroup = {
  groupId: number
  /** Subset pilihan untuk item ini (misal topping mie kuah). Kosong = semua pilihan grup. */
  optionIds?: number[]
}

export type MenuItem = {
  id: number
  slug: string
  name: string
  description: string
  price: number
  /** Harga normal yang dicoret (paket). */
  compareAtPrice?: number
  categoryId: number
  labels: Label[]
  image: string
  imageCut?: string
  gallery: string[]
  isAvailable: boolean
  isRecommended: boolean
  isFeatured: boolean
  sort: number
  optionGroups: ItemOptionGroup[]
}

export type Option = {
  id: number
  groupId: number
  name: string
  /** Teks kecil di tombol, misal "Sedang" untuk pedas 2. */
  hint?: string
  priceDelta: number
  image?: string
  sort: number
  isDefault: boolean
}

export type OptionGroup = {
  id: number
  key: string
  name: string
  required: boolean
  multi: boolean
  options: Option[]
}

export type Table = { id: number; code: string; label: string; active: boolean }

export type TableSession = {
  id: string
  tableId: number
  openedAt: number
  lastActivityAt: number
  closedAt?: number
}

export type SessionDevice = { id: string; sessionId: string; joinedAt: number }

export type RoundItemOption = { groupKey: string; groupName: string; optionId: number; name: string; priceDelta: number }

export type RoundItem = {
  itemId: number
  nameSnapshot: string
  image: string
  unitPrice: number
  qty: number
  options: RoundItemOption[]
  note?: string
}

export type Round = {
  id: string
  sessionId: string
  deviceId: string
  tableNo: number
  /** Ronde ke-N di meja (sesi). */
  numberInTable: number
  status: RoundStatus
  subtotal: number
  service: number
  pb1: number
  total: number
  createdAt: number
  paidAt?: number
  cookingAt?: number
  readyAt?: number
  servedAt?: number
  /** Nomor urut dapur, diberikan saat lunas. */
  kitchenNo?: number
  items: RoundItem[]
}

export type Payment = {
  id: string
  roundId: string
  method: PayMethod
  status: PayStatus
  amount: number
  provider: string
  providerRef?: string
  qrString?: string
  cashCode?: string
  expiresAt?: number
  paidAt?: number
  createdAt: number
}

export type WaiterCall = {
  id: string
  sessionId: string
  deviceId: string
  tableNo: number
  type: string
  note?: string
  createdAt: number
  doneAt?: number
}

export type Staff = { id: number; name: string; role: StaffRole; pin: string; active: boolean }

/** Jam per hari, indeks 0 = Minggu sampai 6 = Sabtu. null = libur. Format "HH:MM" WIB. */
export type DayHours = { open: string; close: string; kitchenClose: string } | null

export type Setting = {
  servicePct: number
  pb1Pct: number
  serviceOn: boolean
  pb1On: boolean
  taxOrder: TaxOrder
  cashEnabled: boolean
  sessionHours: number
  hours: DayHours[]
  qrisExpiryMinutes: number
}

export type MoveLog = { sessionId: string; fromTableId: number; toTableId: number; at: number }

export type KuahDB = {
  version: number
  seededAt: number
  categories: Category[]
  items: MenuItem[]
  optionGroups: OptionGroup[]
  tables: Table[]
  sessions: TableSession[]
  devices: SessionDevice[]
  rounds: Round[]
  payments: Payment[]
  calls: WaiterCall[]
  staff: Staff[]
  setting: Setting
  moves: MoveLog[]
  kitchenSeq: number
  /** Jejak untuk rate limit: waktu buat ronde per perangkat. */
  roundLog: Record<string, number[]>
}
