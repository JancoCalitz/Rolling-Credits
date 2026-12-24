import * as XLSX from 'xlsx'
import type { DatePrecision, GameStatus, NewGame } from '../types'
import { isoDate, formatGameDate } from '../lib/dates'
import { parseHours, roundHours } from '../lib/hours'

/** One spreadsheet row, ready to insert, plus what the user should know about it. */
export interface ImportRow {
  rowNumber: number // as shown in Excel (1-based)
  game: NewGame
  warnings: string[]
  /** Set when the row cannot be imported as-is. */
  error?: string
}

export interface ParseResult {
  rows: ImportRow[]
  /** Problems with the file as a whole (no header row, missing columns). */
  errors: string[]
}

type Field = 'title' | 'status' | 'started' | 'finished' | 'hours' | 'rating' | 'comment'

/** Match a header cell's text to a field. The rating and hours headers are long sentences. */
function fieldForHeader(header: string): Field | null {
  const h = header.trim().toLowerCase()
  if (h === 'game name') return 'title'
  if (h.startsWith('completed')) return 'status'
  if (h.startsWith('date started')) return 'started'
  if (h.startsWith('date completed')) return 'finished'
  if (h.includes('time spent')) return 'hours'
  if (h.includes('rating')) return 'rating'
  if (h.startsWith('comment')) return 'comment'
  return null
}

/** The raw facts of one cell, kept in import_raw. */
interface RawCell {
  value: string | number | boolean
  text?: string
  formula?: string
  format?: string
}

function rawCell(cell: XLSX.CellObject): RawCell {
  const out: RawCell = { value: cell.v as string | number | boolean }
  if (cell.w !== undefined && String(cell.w) !== String(cell.v)) out.text = cell.w
  if (cell.f) out.formula = cell.f
  if (cell.z && cell.z !== 'General') out.format = String(cell.z)
  return out
}

function isBlank(cell: XLSX.CellObject | undefined): boolean {
  return !cell || cell.v == null || (typeof cell.v === 'string' && cell.v.trim() === '')
}

/** A number format that shows hours (e.g. "[hh]:mm:ss", "d [hh]:mm:ss") means the value is in days. */
function isDurationFormat(z: string | undefined): boolean {
  if (!z) return false
  const stripped = String(z).replace(/"[^"]*"/g, '') // ignore quoted literals
  return /h/i.test(stripped)
}

interface DateResult {
  date: string | null
  precision: DatePrecision | null
  warning?: string
}

/** Excel serial -> ISO date. Day 1 means only the month was known. Never uses a JS Date (timezone safe). */
export function excelSerialToDate(serial: number): { date: string; precision: DatePrecision } | null {
  const p = XLSX.SSF.parse_date_code(serial)
  if (!p || !p.y) return null
  return { date: isoDate(p.y, p.m, p.d), precision: p.d === 1 ? 'month' : 'day' }
}

function readDate(cell: XLSX.CellObject | undefined, label: string): DateResult {
  if (isBlank(cell)) return { date: null, precision: null }
  const c = cell!
  if (c.t === 'n' && typeof c.v === 'number') {
    const d = excelSerialToDate(c.v)
    if (d) return d
    return { date: null, precision: null, warning: `${label}: could not read ${c.v} as a date` }
  }
  const text = String(c.v).trim()
  if (/^never completed$/i.test(text)) return { date: null, precision: null }
  return { date: null, precision: null, warning: `${label}: "${text}" is not a date, left empty` }
}

function readHours(cell: XLSX.CellObject | undefined): { hours: number | null; warning?: string } {
  if (isBlank(cell)) return { hours: null }
  const c = cell!
  if (c.t === 'n' && typeof c.v === 'number') {
    if (isDurationFormat(c.z as string | undefined)) {
      const hours = roundHours(c.v * 24)
      return { hours, warning: `Hours: duration ${c.w ?? c.v} converted to ${hours}` }
    }
    if (c.v < 0) return { hours: null, warning: `Hours: ${c.v} is negative, left empty` }
    return { hours: roundHours(c.v) }
  }
  if (c.f && c.v == null) return { hours: null, warning: `Hours: formula =${c.f} has no calculated value` }
  const parsed = parseHours(String(c.v))
  if (parsed === null || Number.isNaN(parsed)) {
    return { hours: null, warning: `Hours: "${c.v}" is not a number, left empty` }
  }
  return { hours: parsed }
}

function readRating(cell: XLSX.CellObject | undefined): { rating: number | null; warning?: string } {
  if (isBlank(cell)) return { rating: null }
  const n = typeof cell!.v === 'number' ? cell!.v : Number(String(cell!.v).trim().replace(',', '.'))
  if (!Number.isFinite(n) || n < 0 || n > 10) {
    return { rating: null, warning: `Rating: "${cell!.v}" is not between 0 and 10, left empty` }
  }
  const rounded = Math.round(n * 100) / 100 // numeric(4,2)
  return rounded === n
    ? { rating: n }
    : { rating: rounded, warning: `Rating: ${n} rounded to ${rounded}` }
}

function readStatus(
  cell: XLSX.CellObject | undefined,
  hasProgress: boolean,
): { status: GameStatus | null; error?: string } {
  const text = isBlank(cell) ? '' : String(cell!.v).trim().toLowerCase()
  switch (text) {
    case 'yes':
      return { status: 'finished' }
    case 'in progress':
      return { status: 'playing' }
    case 'no':
      return { status: hasProgress ? 'dropped' : 'wishlist' }
    default:
      return {
        status: null,
        error: text
          ? `Completed? is "${String(cell!.v).trim()}"; expected Yes, In Progress or No`
          : 'Completed? is empty; expected Yes, In Progress or No',
      }
  }
}

/** Read the first sheet of the game log. Pure: no network, no clock, no timezone. */
export function parseWorkbook(data: ArrayBuffer | Uint8Array): ParseResult {
  const wb = XLSX.read(data, { type: 'array', cellNF: true, cellFormula: true, cellDates: false })
  const ws = wb.Sheets[wb.SheetNames[0]]
  if (!ws || !ws['!ref']) return { rows: [], errors: ['The first sheet is empty.'] }

  const range = XLSX.utils.decode_range(ws['!ref'])
  const cellAt = (r: number, c: number) => ws[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined

  // Find the header row by its "Game name" cell.
  let headerRow = -1
  for (let r = range.s.r; r <= range.e.r && headerRow < 0; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = cellAt(r, c)
      if (cell && typeof cell.v === 'string' && cell.v.trim().toLowerCase() === 'game name') {
        headerRow = r
        break
      }
    }
  }
  if (headerRow < 0) return { rows: [], errors: ['Could not find a header cell called "Game name".'] }

  const columns = new Map<Field, number>()
  const headers = new Map<number, string>()
  for (let c = range.s.c; c <= range.e.c; c++) {
    const cell = cellAt(headerRow, c)
    if (!cell || typeof cell.v !== 'string') continue
    headers.set(c, cell.v)
    const field = fieldForHeader(cell.v)
    if (field && !columns.has(field)) columns.set(field, c)
  }

  const errors: string[] = []
  const labels: Record<Field, string> = {
    title: 'Game name', status: 'Completed?', started: 'Date started', finished: 'Date completed',
    hours: 'Time spent', rating: 'rating', comment: 'Comments',
  }
  for (const f of ['title', 'status'] as Field[]) {
    if (!columns.has(f)) errors.push(`Missing the "${labels[f]}" column.`)
  }
  if (errors.length) return { rows: [], errors }
  const missingOptional = (['started', 'finished', 'hours', 'rating', 'comment'] as Field[])
    .filter((f) => !columns.has(f))
    .map((f) => `No "${labels[f]}" column found; that field will be empty.`)

  const rows: ImportRow[] = []
  for (let r = headerRow + 1; r <= range.e.r; r++) {
    const get = (f: Field) => (columns.has(f) ? cellAt(r, columns.get(f)!) : undefined)
    const titleCell = get('title')
    if (isBlank(titleCell)) continue // rows without a title are skipped

    const warnings: string[] = []
    const started = readDate(get('started'), 'Date started')
    const finished = readDate(get('finished'), 'Date completed')
    const hours = readHours(get('hours'))
    const rating = readRating(get('rating'))
    for (const w of [started.warning, finished.warning, hours.warning, rating.warning]) if (w) warnings.push(w)

    const hasProgress =
      started.date !== null || finished.date !== null || hours.hours !== null || rating.rating !== null
    const status = readStatus(get('status'), hasProgress)

    if (started.date && finished.date && finished.date < started.date) {
      warnings.push(
        `Completed (${formatGameDate(finished.date, finished.precision)}) is before started (${formatGameDate(started.date, started.precision)})`,
      )
    }

    const commentCell = get('comment')
    const comment = isBlank(commentCell) ? null : String(commentCell!.v)

    // Keep every non-empty cell of the row, keyed by its header text.
    const raw: Record<string, unknown> = { row: r + 1 }
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = cellAt(r, c)
      if (isBlank(cell)) continue
      raw[headers.get(c) ?? XLSX.utils.encode_col(c)] = rawCell(cell!)
    }

    rows.push({
      rowNumber: r + 1,
      warnings,
      error: status.error,
      game: {
        title: String(titleCell!.v), // kept exactly as written
        status: status.status ?? 'wishlist',
        started_on: started.date,
        started_precision: started.precision,
        finished_on: finished.date,
        finished_precision: finished.precision,
        hours: hours.hours,
        fun_rating: rating.rating,
        comment,
        played_with: null,
        cover_url: null,
        import_raw: raw,
      },
    })
  }

  return { rows, errors: missingOptional }
}
