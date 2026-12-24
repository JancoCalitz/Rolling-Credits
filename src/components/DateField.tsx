import type { DatePrecision } from '../types'
import { isoDate } from '../lib/dates'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface DateValue {
  date: string | null
  precision: DatePrecision | null
}

interface Props {
  label: string
  value: DateValue
  onChange: (v: DateValue) => void
}

function daysIn(y: number, m: number) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/**
 * Month + year, with an optional day. Leaving the day empty stores month precision
 * (saved as the 1st). Built from selects so it works the same in every browser.
 */
export function DateField({ label, value, onChange }: Props) {
  const [y, m, d] = value.date ? value.date.split('-').map(Number) : [0, 0, 0]
  const day = value.precision === 'day' ? d : 0
  const thisYear = new Date().getFullYear()
  const years: number[] = []
  for (let yr = thisYear + 1; yr >= 1980; yr--) years.push(yr)

  function set(year: number, month: number, dd: number) {
    if (!year || !month) return onChange({ date: null, precision: null })
    const safeDay = dd ? Math.min(dd, daysIn(year, month)) : 0
    onChange({ date: isoDate(year, month, safeDay || 1), precision: safeDay ? 'day' : 'month' })
  }

  return (
    <fieldset className="date-field">
      <legend>{label}</legend>
      <select aria-label={`${label} day`} value={day} onChange={(e) => set(y, m, Number(e.target.value))} disabled={!y}>
        <option value={0}>Day –</option>
        {y && m ? Array.from({ length: daysIn(y, m) }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>) : null}
      </select>
      <select
        aria-label={`${label} month`}
        value={m}
        onChange={(e) => set(y || thisYear, Number(e.target.value), day)}
      >
        <option value={0}>Month</option>
        {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
      </select>
      <select
        aria-label={`${label} year`}
        value={y}
        onChange={(e) => set(Number(e.target.value), m || (Number(e.target.value) ? 1 : 0), day)}
      >
        <option value={0}>Year</option>
        {years.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
      </select>
      {value.date && (
        <button type="button" className="btn-small" onClick={() => onChange({ date: null, precision: null })} aria-label={`Clear ${label}`}>
          ✕
        </button>
      )}
    </fieldset>
  )
}
