import { Link } from 'react-router-dom'
import type { Game } from '../types'
import { Cover } from './Cover'

/** His perfect 10s, displayed like trophies on a lit shelf. */
export function HallOfFame({ games }: { games: Game[] }) {
  const perfect = games
    .filter((g) => g.fun_rating === 10)
    .sort((a, b) => (b.finished_on ?? b.started_on ?? '').localeCompare(a.finished_on ?? a.started_on ?? ''))
  if (perfect.length === 0) return null
  return (
    <section className="hof" aria-label="Hall of Fame">
      <div className="hof-head">
        <h3>Hall of Fame</h3>
        <span className="muted small">{perfect.length} perfect {perfect.length === 1 ? '10' : '10s'}</span>
      </div>
      <div className="hof-stage">
        <div className="hof-row">
          {perfect.map((g, i) => (
            <Link key={g.id} to={`/game/${g.id}`} className="hof-item rise" style={{ ['--i' as string]: i }} title={g.title}>
              <Cover game={g} />
            </Link>
          ))}
        </div>
        <div className="hof-plank" aria-hidden="true" />
      </div>
    </section>
  )
}
