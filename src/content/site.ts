/**
 * Teks tetap dan kontak. Kuah adalah brand fiktif (tema showcase All Fill Dev);
 * kontak memakai data All Fill Dev (PRD 4.10). Jangan menulis kontak langsung di komponen.
 */
export const site = {
  brand: {
    name: 'Kuah',
    tagline: 'Duduk, pindai, pesan.',
    about: 'Mie kuah, rice bowl, dan es yang seger. Duduk, pindai, pesan.',
  },
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://temaN.allfilldev.com',
  contact: {
    whatsapp: '62895326422692',
    whatsappDisplay: '+62 895-3264-22692',
    email: 'info@allfilldev.com',
    address: 'Pd. Bukit Agung No.1 Blok H, Sumurboto, Banyumanik, Semarang',
    maps: 'https://maps.app.goo.gl/rhZBkKp7CNydwZQh7',
    instagram: { url: 'https://www.instagram.com/allfilldev', handle: '@allfilldev' },
  },
  /** CTA tema, hanya di Sambutan dan Info kedai. */
  studio: {
    name: 'All Fill Dev',
    label: 'Pesan tema ini · All Fill Dev',
    message: 'Halo All Fill Dev, saya sudah mencoba tema Kuah (pesan dan bayar dari meja) dan ingin konsultasi.',
  },
} as const

export const studioWaUrl = `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(site.studio.message)}`

/** URL kartu QR meja. */
export function tableUrl(code: string): string {
  return `${site.url.replace(/\/$/, '')}/?meja=${encodeURIComponent(code)}`
}
