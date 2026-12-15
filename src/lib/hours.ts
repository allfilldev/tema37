import type { DayHours } from './types'

export type OpenState = 'BUKA' | 'DAPUR_TUTUP' | 'TUTUP'
export type HoursInfo = {
  state: OpenState
  today: DayHours
  /** Jam buka berikutnya bila tutup, misal { day: 'Senin', time: '07.00' }. */
  next?: { day: string; time: string; isToday: boolean; isTomorrow: boolean }
}

export const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const WIB_OFFSET = 7 * 3600 * 1000

/** Hari (0 = Minggu) dan menit sejak tengah malam di Asia/Jakarta (UTC+7, tanpa DST). */
export function wibClock(now: number): { day: number; minutes: number } {
  const d = new Date(now + WIB_OFFSET)
  return { day: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() }
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** "21:30" → "21.30" (gaya penulisan jam Indonesia). */
export function dotTime(hhmm: string): string {
  return hhmm.replace(':', '.')
}

export function hoursInfo(hours: DayHours[], now: number): HoursInfo {
  const { day, minutes } = wibClock(now)
  const today = hours[day]
  if (today) {
    const open = toMinutes(today.open)
    const close = toMinutes(today.close)
    const kitchen = toMinutes(today.kitchenClose)
    if (minutes >= open && minutes < close) {
      return { state: minutes < kitchen ? 'BUKA' : 'DAPUR_TUTUP', today }
    }
    if (minutes < open) {
      return { state: 'TUTUP', today, next: { day: DAY_NAMES[day], time: dotTime(today.open), isToday: true, isTomorrow: false } }
    }
  }
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7
    const h = hours[d]
    if (h) return { state: 'TUTUP', today, next: { day: DAY_NAMES[d], time: dotTime(h.open), isToday: false, isTomorrow: i === 1 } }
  }
  return { state: 'TUTUP', today }
}

/** Teks jam buka berikutnya: "Buka lagi besok, Senin 07.00". */
export function nextOpenText(info: HoursInfo): string {
  if (!info.next) return 'Jam buka belum diatur'
  const { day, time, isToday, isTomorrow } = info.next
  if (isToday) return `Buka hari ini pukul ${time}`
  if (isTomorrow) return `Buka lagi besok, ${day} ${time}`
  return `Buka lagi ${day} ${time}`
}

/**
 * Baris jam untuk layar Tutup dan Info, hari berurutan dengan jam sama digabung, mulai Senin:
 * [{ label: 'Senin sampai Sabtu', value: '07.00 sampai 22.00', kitchen: '21.30' }, { label: 'Minggu', value: 'Tutup' }]
 */
export function hoursRows(hours: DayHours[]): { label: string; value: string; kitchen?: string }[] {
  const order = [1, 2, 3, 4, 5, 6, 0]
  const key = (h: DayHours) => (h ? `${h.open}-${h.close}-${h.kitchenClose}` : 'tutup')
  const rows: { days: number[]; h: DayHours }[] = []
  for (const d of order) {
    const last = rows[rows.length - 1]
    if (last && key(last.h) === key(hours[d])) last.days.push(d)
    else rows.push({ days: [d], h: hours[d] })
  }
  return rows.map(({ days, h }) => ({
    label: days.length > 1 ? `${DAY_NAMES[days[0]]} sampai ${DAY_NAMES[days[days.length - 1]]}` : DAY_NAMES[days[0]],
    value: h ? `${dotTime(h.open)} sampai ${dotTime(h.close)}` : 'Tutup',
    kitchen: h ? dotTime(h.kitchenClose) : undefined,
  }))
}
