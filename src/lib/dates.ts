import type { DatePrecision } from '../types'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** Build an ISO date string (yyyy-mm-dd) without going through a JS Date. */
export function isoDate(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** "2023-12-01" + month -> "December 2023"; "2026-04-02" + day -> "2 April 2026". */
export function formatGameDate(iso: string | null, precision: DatePrecision | null): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const month = MONTHS[m - 1] ?? '?'
  return precision === 'day' ? `${d} ${month} ${y}` : `${month} ${y}`
}
