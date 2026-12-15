'use client'

import QRCode from 'qrcode'
import { useEffect, useState } from 'react'

/** QR sebagai SVG inline, dibuat dari data (bukan gambar contoh canvas). */
export function QrCode({ value, size, label, className = '' }: { value: string; size: number; label: string; className?: string }) {
  const [svg, setSvg] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    QRCode.toString(value, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#14121C', light: '#FFFFFF' } }).then((s) => {
      if (alive) setSvg(s)
    })
    return () => {
      alive = false
    }
  }, [value])
  return (
    <div
      role="img"
      aria-label={label}
      className={`bg-white [&>svg]:h-full [&>svg]:w-full ${className}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  )
}

/** Unduh QR sebagai PNG (tombol "Simpan gambar QR"). */
export async function downloadQrPng(value: string, filename: string, caption?: string) {
  const qr = await QRCode.toDataURL(value, { margin: 2, width: 720, color: { dark: '#14121C', light: '#FFFFFF' } })
  let url = qr
  if (caption) {
    const img = new Image()
    img.src = qr
    await img.decode()
    const c = document.createElement('canvas')
    c.width = 720
    c.height = 820
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(img, 0, 0, 720, 720)
    ctx.fillStyle = '#14121C'
    ctx.font = '800 40px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(caption, 360, 780)
    url = c.toDataURL('image/png')
  }
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}
