import type { SortDir, SortKey, StatusFilter } from '../lib/shelf'
import { STATUS_LABELS } from '../lib/shelf'
import type { GameStatus } from '../types'

export interface ShelfState {
  status: StatusFilter
  query: string
  sort: SortKey
  dir: SortDir
}

interface Props {
  state: ShelfState
  onChange: (s: ShelfState) => void
}

const FILTERS: StatusFilter[] = ['all', 'playing', 'finished', 'dropped', 'wishlist']
const SORTS: { key: SortKey; label: string }[] = [
  { key: 'date', label: 'Date' },
  { key: 'rating', label: 'Rating' },
  { key: 'hours', label: 'Hours' },
  { key: 'title', label: 'Title' },
]

export function ShelfControls({ state, onChange }: Props) {
  return (
    <div className="shelf-controls">
      <input
        type="search"
        placeholder="Search games"
        aria-label="Search games"
        value={state.query}
        onChange={(e) => onChange({ ...state, query: e.target.value })}
      />
      <div className="chips" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={`chip ${state.status === f ? 'chip-on' : ''}`}
            aria-pressed={state.status === f}
            onClick={() => onChange({ ...state, status: f })}
          >
            {f === 'all' ? 'All' : STATUS_LABELS[f as GameStatus]}
          </button>
        ))}
      </div>
      <div className="sort-row">
        <label className="inline">
          Sort
          <select
            value={SORTS.some((s) => s.key === state.sort) ? state.sort : 'date'}
            onChange={(e) => {
              const sort = e.target.value as SortKey
              onChange({ ...state, sort, dir: sort === 'title' ? 'asc' : 'desc' })
            }}
          >
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
        <button
          type="button"
          className="btn-small"
          onClick={() => onChange({ ...state, dir: state.dir === 'asc' ? 'desc' : 'asc' })}
          aria-label={state.dir === 'asc' ? 'Ascending, tap for descending' : 'Descending, tap for ascending'}
        >
          {state.dir === 'asc' ? '↑' : '↓'}
        </button>
      </div>
    </div>
  )
}
