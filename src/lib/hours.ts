/**
 * Parse hours typed by the user: "68.5", "68,5", "68:34" (h:mm) or "68:34:10" (h:mm:ss).
 * Returns null for blank input and NaN for input that is not a valid duration.
 */
export function parseHours(input: string): number | null {
  const s = input.trim()
  if (s === '') return null
  if (s.includes(':')) {
    const parts = s.split(':')
    if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return NaN
    const [h, m = '0', sec = '0'] = parts
    const mins = Number(m)
    const secs = Number(sec)
    if (parts.length > 1 && (mins >= 60 || m.length !== 2)) return NaN
    if (parts.length > 2 && (secs >= 60 || sec.length !== 2)) return NaN
    return roundHours(Number(h) + mins / 60 + secs / 3600)
  }
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? roundHours(n) : NaN
}

/** The database stores hours as numeric(6,2). */
export function roundHours(h: number): number {
  return Math.round(h * 100) / 100
}

/** 68.57 -> "68.6 h"; 8 -> "8 h". */
export function formatHours(h: number | null): string {
  if (h == null) return ''
  const rounded = Math.round(h * 10) / 10
  return `${rounded} h`
}
