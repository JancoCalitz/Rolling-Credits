import { Link } from 'react-router-dom'
import type { Game } from '../types'
import { formatGameDate } from '../lib/dates'
import { formatHours } from '../lib/hours'
import { Ambient, Cover } from './Cover'

function Banner({ game }: { game: Game }) {
  const since = formatGameDate(game.started_on, game.started_precision)
  return (
    <Link to={`/game/${game.id}`} viewTransition className="np-banner">
      <Ambient game={game} className="np-ambient" />
      <div className="np-cover"><Cover game={game} transition showPlaying /></div>
      <div className="np-info">
        <p className="np-kicker"><span className="np-dot" aria-hidden="true" /> Now playing</p>
        <h2 className="np-title">{game.title}</h2>
        <p className="np-meta">
          {[since && `Since ${since}`, game.hours != null && formatHours(game.hours), game.played_with && `with ${game.played_with}`]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
        <span className="np-cta">Open ›</span>
      </div>
    </Link>
  )
}

/** Cinematic banner(s) for the games being played right now. */
export function NowPlaying({ games }: { games: Game[] }) {
  if (games.length === 0) return null
  return (
    <section className={`np ${games.length > 1 ? 'np-many' : ''}`} aria-label="Now playing">
      {games.map((g) => <Banner key={g.id} game={g} />)}
    </section>
  )
}
