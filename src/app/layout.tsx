import type { Metadata, Viewport } from 'next'
import { site } from '@/content/site'
import { vietnam } from '@/fonts'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `Kuah · ${site.brand.tagline}`, template: 'Kuah · %s' },
  description: site.brand.about,
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#14121C', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={vietnam.variable}>
      <body>{children}</body>
    </html>
  )
}
