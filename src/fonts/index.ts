import localFont from 'next/font/local'

/** Be Vietnam Pro 400 sampai 800, self-host (PRD 3.1). */
export const vietnam = localFont({
  src: [
    { path: './be-vietnam-pro-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './be-vietnam-pro-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './be-vietnam-pro-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './be-vietnam-pro-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './be-vietnam-pro-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-vietnam',
  adjustFontFallback: 'Arial',
})
