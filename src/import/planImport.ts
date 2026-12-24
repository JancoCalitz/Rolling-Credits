import type { ImportRow } from './parseWorkbook'

export interface SkippedRow {
  row: ImportRow
  reason: string
}

export interface ImportPlan {
  toInsert: ImportRow[]
  skipped: SkippedRow[]
}

const key = (title: string) => title.trim().toLocaleLowerCase()

/**
 * Decide what to save. Never overwrites: titles that already exist (ignoring case)
 * are skipped, as are repeats within the file and rows with errors.
 */
export function planImport(rows: ImportRow[], existingTitles: string[]): ImportPlan {
  const existing = new Set(existingTitles.map(key))
  const seen = new Set<string>()
  const toInsert: ImportRow[] = []
  const skipped: SkippedRow[] = []

  for (const row of rows) {
    const k = key(row.game.title)
    if (row.error) skipped.push({ row, reason: row.error })
    else if (existing.has(k)) skipped.push({ row, reason: 'Already in your journal' })
    else if (seen.has(k)) skipped.push({ row, reason: 'Appears earlier in this file' })
    else {
      seen.add(k)
      toInsert.push(row)
    }
  }
  return { toInsert, skipped }
}
