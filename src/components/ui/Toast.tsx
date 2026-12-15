'use client'

import { useEffect, useState } from 'react'

const EVENT = 'kuah-toast'

/** Tampilkan toast 3 detik (M8). */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }))
}

export function ToastHost({ className = '' }: { className?: string }) {
  const [msg, setMsg] = useState<{ text: string; key: number } | null>(null)
  useEffect(() => {
    const on = (e: Event) => setMsg({ text: (e as CustomEvent<string>).detail, key: Date.now() })
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 3000)
    return () => clearTimeout(t)
  }, [msg])
  return (
    <div aria-live="polite" className={`pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4 ${className}`}>
      {msg && (
        <p key={msg.key} className="rounded-2xl bg-ink px-4 py-3 text-sm font-bold text-white motion-safe:animate-toast">
          {msg.text}
        </p>
      )}
    </div>
  )
}
