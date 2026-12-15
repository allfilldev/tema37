/** Tab Admin (PRD 4.7). Hanya Menu yang punya mockup; tab lain menunggu mockup di canvas. */
export const ADMIN_TABS = [
  { id: 'menu', label: 'Menu', ready: true },
  { id: 'kategori', label: 'Kategori dan opsi', ready: false },
  { id: 'meja', label: 'Meja dan kartu QR', ready: false },
  { id: 'jam', label: 'Jam buka', ready: false },
  { id: 'pajak', label: 'Pajak dan service', ready: false },
  { id: 'pembayaran', label: 'Pembayaran', ready: false },
  { id: 'staf', label: 'Staf', ready: false },
  { id: 'laporan', label: 'Laporan', ready: false },
] as const
