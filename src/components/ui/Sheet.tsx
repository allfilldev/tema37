'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  /** Sembunyikan judul secara visual (tetap dibaca pembaca layar). */
  hideTitle?: boolean
  /** Sheet tidak bisa ditutup (misal QR kedaluwarsa, wajib memilih aksi). */
  dismissible?: boolean
  className?: string
  /** Konten sebelum judul (ikon, chip). */
  lead?: React.ReactNode
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

/**
 * Sheet dari bawah (PRD 8, M1): latar meredup, tutup dengan geser ke bawah, Esc, atau ketuk latar.
 * role="dialog", aria-modal, fokus masuk dan kembali ke pemicu.
 */
export function Sheet({ open, onClose, title, children, hideTitle, dismissible = true, className = '', lead }: Props) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const [drag, setDrag] = useState(0)
  const start = useRef<number | null>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  if (open && !mounted) {
    setMounted(true)
    setClosing(false)
  }
  if (!open && mounted && !closing) setClosing(true)

  useEffect(() => {
    if (!closing) return
    const t = setTimeout(() => {
      setMounted(false)
      setClosing(false)
      setDrag(0)
    }, 180)
    return () => clearTimeout(t)
  }, [closing])

  const requestClose = useCallback(() => {
    if (dismissible) onClose()
  }, [dismissible, onClose])

  useEffect(() => {
    if (!mounted || closing) return
    returnTo.current = document.activeElement as HTMLElement | null
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? panel.current)?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
      returnTo.current?.focus?.()
    }
  }, [mounted, closing])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      requestClose()
    }
    if (e.key === 'Tab' && panel.current) {
      const els = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!els.length) return
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  }

  if (!mounted) return null

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKey}>
      <div
        className={`absolute inset-0 bg-scrim transition-opacity duration-[180ms] motion-safe:animate-scrim-in ${closing ? 'opacity-0' : 'opacity-100'}`}
        onClick={requestClose}
        aria-hidden="true"
      />
      <div className="pointer-events-none relative mx-auto flex h-full max-w-[430px] flex-col justify-end">
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={id}
          tabIndex={-1}
          style={{ transform: `translateY(${closing ? '100%' : `${drag}px`})` }}
          className={`pointer-events-auto max-h-[92dvh] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[max(28px,env(safe-area-inset-bottom))] pt-3 outline-none ${
            drag ? '' : 'transition-transform duration-[180ms] ease-in'
          } motion-safe:animate-sheet-in ${className}`}
        >
          <div
            className="-mx-5 -mt-3 flex cursor-grab touch-none justify-center pb-3 pt-3"
            onPointerDown={(e) => {
              if (!dismissible) return
              start.current = e.clientY
              ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (start.current !== null) setDrag(Math.max(0, e.clientY - start.current))
            }}
            onPointerUp={() => {
              if (start.current === null) return
              start.current = null
              if (drag > 80) requestClose()
              else setDrag(0)
            }}
          >
            <span className="h-[5px] w-11 rounded-full bg-handle" aria-hidden="true" />
          </div>
          {lead}
          <h2 id={id} className={hideTitle ? 'sr-only' : 'text-[26px] font-extrabold leading-tight'}>
            {title}
          </h2>
          {children}
        </div>
      </div>
    </div>
  )
}
