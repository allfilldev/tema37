'use client'

import { toast } from '@/components/ui/Toast'
import { getStaff } from './auth'
import type { Result, StaffCtx } from './mock/api'
import { mutate } from './mock/store'
import type { KuahDB } from './types'

/** Jalankan aksi staf (pengganti server action): cek sesi, mutasi atomik, toast bila gagal. */
export function staffAction(fn: (db: KuahDB, ctx: StaffCtx) => Result): boolean {
  const s = getStaff()
  if (!s) {
    toast('Waktu masukmu sudah habis. Masuk lagi pakai PIN.')
    return false
  }
  const res = mutate((db) => fn(db, { staff: { id: s.id, role: s.role }, now: Date.now() }))
  if (!res.ok) toast(res.error)
  return res.ok
}
