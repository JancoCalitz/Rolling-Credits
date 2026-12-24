import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import fs from 'node:fs'
import path from 'node:path'
import { excelSerialToDate, parseWorkbook } from './parseWorkbook'
import { planImport } from './planImport'

type Cell = XLSX.CellObject | string | number | undefined

const HEADERS = [
  'Game name',
  'Completed?',
  'Date started',
  'Date completed',
  'Time spent in game according to Xbox app (if not stated, I did not track the time)',
  "Dirko's rating of how FUN the game was (out of 10)",
  'Comments',
]

const month = (v: number): XLSX.CellObject => ({ t: 'n', v, z: 'mmmm yyyy' })

/** Build an .xlsx in memory laid out like the real file: header on row 2, data from B3. */
function workbook(rows: Cell[][], headers = HEADERS): Uint8Array {
  const ws: XLSX.WorkSheet = {}
  const put = (r: number, c: number, cell: Cell) => {
    if (cell === undefined) return
    const obj: XLSX.CellObject =
      typeof cell === 'string' ? { t: 's', v: cell } : typeof cell === 'number' ? { t: 'n', v: cell } : cell
    ws[XLSX.utils.encode_cell({ r, c })] = obj
  }
  headers.forEach((h, i) => put(1, i + 1, h))
  rows.forEach((row, ri) => row.forEach((cell, ci) => put(ri + 2, ci + 1, cell)))
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 1 }, e: { r: rows.length + 3, c: headers.length } })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }))
}

describe('dates', () => {
  it('day 1 means month precision', () => {
    expect(excelSerialToDate(45261)).toEqual({ date: '2023-12-01', precision: 'month' })
  })
  it('any other day means day precision', () => {
    expect(excelSerialToDate(46114)).toEqual({ date: '2026-04-02', precision: 'day' })
  })
  it('does not shift the month whatever the local timezone', () => {
    const before = process.env.TZ
    for (const tz of ['Africa/Johannesburg', 'Pacific/Kiritimati', 'America/Los_Angeles']) {
      process.env.TZ = tz
      expect(excelSerialToDate(45627)?.date).toBe('2024-12-01')
    }
    process.env.TZ = before
  })
  it('reads "Never completed" as no date', () => {
    const { rows } = parseWorkbook(workbook([['Game', 'No', month(45931), 'Never completed', undefined, 4]]))
    expect(rows[0].game.finished_on).toBeNull()
    expect(rows[0].game.finished_precision).toBeNull()
    expect(rows[0].warnings).toEqual([])
  })
  it('stores the precision of each date separately', () => {
    const { rows } = parseWorkbook(
      workbook([['Elden Ring', 'Yes', month(45992), { t: 'n', v: 46114, z: 'd mmmm yyyy' }]]),
    )
    expect(rows[0].game).toMatchObject({
      started_on: '2025-12-01', started_precision: 'month',
      finished_on: '2026-04-02', finished_precision: 'day',
    })
  })
})

describe('hours', () => {
  it('uses the calculated value of a formula', () => {
    const { rows } = parseWorkbook(workbook([['Skyrim', 'Yes', , , { t: 'n', v: 72.5, f: '24+24+24+0.5' }]]))
    expect(rows[0].game.hours).toBe(72.5)
    expect(rows[0].game.import_raw).toMatchObject({ [HEADERS[4]]: { value: 72.5, formula: '24+24+24+0.5' } })
  })
  it('converts a [hh]:mm:ss duration from days to hours', () => {
    const { rows } = parseWorkbook(
      workbook([['Elden Ring', 'Yes', , , { t: 'n', v: 2.8569444444444443, z: '[hh]:mm:ss' }]]),
    )
    expect(rows[0].game.hours).toBe(68.57)
  })
  it('converts a d [hh]:mm:ss duration too', () => {
    const { rows } = parseWorkbook(workbook([['X', 'Yes', , , { t: 'n', v: 2.8569444444444443, z: 'd [hh]:mm:ss' }]]))
    expect(rows[0].game.hours).toBe(68.57)
  })
  it('keeps plain numbers as hours', () => {
    const { rows } = parseWorkbook(workbook([['Nine Sols', 'Yes', , , 34]]))
    expect(rows[0].game.hours).toBe(34)
  })
})

describe('blanks and statuses', () => {
  it('blank means null, never zero', () => {
    const { rows } = parseWorkbook(workbook([['It Takes Two', 'Yes', month(45261), month(45444), undefined, 10]]))
    expect(rows[0].game.hours).toBeNull()
    expect(rows[0].game.comment).toBeNull()
  })
  it('skips rows without a title', () => {
    const { rows } = parseWorkbook(workbook([['A', 'Yes'], [undefined, 'Yes', month(45261)], ['  ', 'No'], ['B', 'No']]))
    expect(rows.map((r) => r.game.title)).toEqual(['A', 'B'])
  })
  it('maps Yes / In Progress / No', () => {
    const { rows } = parseWorkbook(
      workbook([
        ['A', 'Yes'],
        ['B', 'In Progress', month(45992)],
        ['C', 'No', month(45931), 'Never completed', undefined, 4],
        ['D', 'No'],
      ]),
    )
    expect(rows.map((r) => r.game.status)).toEqual(['finished', 'playing', 'dropped', 'wishlist'])
  })
  it('flags an unknown status as an error', () => {
    const { rows } = parseWorkbook(workbook([['A', 'Maybe']]))
    expect(rows[0].error).toMatch(/Maybe/)
  })
  it('keeps the title and comment exactly as written', () => {
    const comment = 'Line one.\nLine two, with "quotes" & 10/10!'
    const { rows } = parseWorkbook(workbook([['Clone drone in the danger zone', 'Yes', , , , , comment]]))
    expect(rows[0].game.title).toBe('Clone drone in the danger zone')
    expect(rows[0].game.comment).toBe(comment)
  })
  it('finds columns by header text, in any order', () => {
    const headers = ['Comments', 'Game name', "Dirko's rating (out of 10)", 'Completed?']
    const { rows } = parseWorkbook(workbook([['Nice', 'Hades', 9.5, 'Yes']], headers))
    expect(rows[0].game).toMatchObject({ title: 'Hades', comment: 'Nice', fun_rating: 9.5, status: 'finished' })
  })
  it('reports a missing header row', () => {
    expect(parseWorkbook(workbook([['A']], ['Name'])).errors[0]).toMatch(/Game name/)
  })
})

describe('planImport', () => {
  const { rows } = parseWorkbook(workbook([['Skyrim', 'Yes'], ['Hades', 'Yes'], ['hades', 'No'], ['Bad', '??']]))
  it('skips existing titles ignoring case, repeats, and errors', () => {
    const plan = planImport(rows, ['SKYRIM'])
    expect(plan.toInsert.map((r) => r.game.title)).toEqual(['Hades'])
    expect(plan.skipped.map((s) => [s.row.game.title, s.reason])).toEqual([
      ['Skyrim', 'Already in your journal'],
      ['hades', 'Appears earlier in this file'],
      ['Bad', expect.stringMatching(/\?\?/)],
    ])
  })
})

// Acceptance check against the real spreadsheet. It is never committed, so this only runs locally.
const realFile = fs.readdirSync(path.resolve('.')).find((f) => /\.xlsx$/i.test(f) && !f.startsWith('~$'))
describe.skipIf(!realFile)('real spreadsheet', () => {
  it('matches the acceptance check', () => {
    const { rows, errors } = parseWorkbook(fs.readFileSync(path.resolve(realFile!)))
    expect(errors).toEqual([])
    expect(rows).toHaveLength(17)
    expect(rows.every((r) => !r.error)).toBe(true)
    const count = (s: string) => rows.filter((r) => r.game.status === s).length
    expect([count('finished'), count('playing'), count('dropped'), count('wishlist')]).toEqual([14, 1, 1, 1])
    const withHours = rows.filter((r) => r.game.hours != null)
    expect(withHours).toHaveLength(12)
    expect(withHours.reduce((s, r) => s + r.game.hours!, 0)).toBeCloseTo(413.8, 1)
    expect(rows.filter((r) => r.game.fun_rating != null)).toHaveLength(15)
    expect(rows.filter((r) => r.game.comment != null)).toHaveLength(15)
  })
})

describe('ratings', () => {
  it('keeps quarter points', () => {
    const { rows } = parseWorkbook(workbook([['A', 'Yes', , , , 8.25], ['B', 'Yes', , , , 8.75]]))
    expect(rows.map((r) => r.game.fun_rating)).toEqual([8.25, 8.75])
    expect(rows.every((r) => r.warnings.length === 0)).toBe(true)
  })
})
