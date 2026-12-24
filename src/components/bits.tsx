import type { GameStatus } from '../types'
import { STATUS_LABELS } from '../lib/shelf'

export function StatusBadge({ status }: { status: GameStatus }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>
}

export function Rating({ value }: { value: number | null }) {
  if (value == null) return null
  return (
    <span className="rating" aria-label={`Fun rating ${value} out of 10`}>
      ★ {value}
    </span>
  )
}

/** RAWG's terms require a visible link wherever their data or images appear. */
export function RawgCredit() {
  return (
    <p className="rawg-credit">
      Cover art from{' '}
      <a href="https://rawg.io" target="_blank" rel="noopener noreferrer">RAWG</a>
    </p>
  )
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-note" role="alert">
      <p className="error">{message}</p>
      {onRetry && <button className="btn-ghost" onClick={onRetry}>Try again</button>}
    </div>
  )
}
