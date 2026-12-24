import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Game } from '../types'
import { formatGameDate } from '../lib/dates'
import { formatHours } from '../lib/hours'
import { useGames } from '../data/GamesProvider'
import { Ambient, Cover } from './Cover'
import { RawgCredit, StatusBadge } from './bits'
import { CoverPicker } from './CoverPicker'
import { ShareButton } from './ShareButton'
import { gameCard, slug } from '../lib/shareCard'

/** The body of the game page: used full-screen on phone and in the side panel on PC. */
export function GameDetails({ game, onDeleted }: { game: Game; onDeleted: () => void }) {
  const { removeGame, playCredits, saveGame } = useGames()
  const [picking, setPicking] = useState(false)
  const navigate = useNavigate()

  async function onDelete() {
    if (!window.confirm(`Delete "${game.title}"? This cannot be undone.`)) return
    await removeGame(game.id)
    onDeleted()
  }

  const started = formatGameDate(game.started_on, game.started_precision)
  const finished = formatGameDate(game.finished_on, game.finished_precision)

  return (
    <article className="details">
      <Ambient game={game} />
      <div className="details-cover">
        <Cover game={game} size="large" transition />
        <button className="btn-small cover-change" onClick={() => setPicking(true)}>
          {game.cover_url ? 'Change cover' : 'Find cover'}
        </button>
      </div>
      <div className="details-body">
        <h2 className="details-title">{game.title}</h2>
        <StatusBadge status={game.status} />

        <dl className="facts">
          {started && (<><dt>Started</dt><dd>{started}</dd></>)}
          {finished && (<><dt>Finished</dt><dd>{finished}</dd></>)}
          {game.hours != null && (<><dt>Hours</dt><dd>{formatHours(game.hours)}</dd></>)}
          {game.fun_rating != null && (<><dt>Fun</dt><dd className="rating">★ {game.fun_rating} / 10</dd></>)}
          {game.played_with && (<><dt>Played with</dt><dd>{game.played_with}</dd></>)}
        </dl>

        {game.comment && <p className="comment">{game.comment}</p>}

        <div className="details-actions">
          {game.status !== 'finished' && (
            <button className="btn-primary" onClick={() => navigate(`/game/${game.id}/edit?finish=1`)}>
              Finish
            </button>
          )}
          {game.status === 'finished' && (
            <button className="btn-ghost" onClick={() => playCredits(game)}>▶ Roll credits</button>
          )}
          <Link className="btn-ghost" to={`/game/${game.id}/edit`}>Edit</Link>
          <ShareButton make={() => gameCard(game)} filename={`${slug(game.title)}.png`} title={game.title} />
          <button className="btn-ghost btn-danger" onClick={onDelete}>Delete</button>
        </div>
        {game.cover_url && <RawgCredit />}
      </div>
      {picking && (
        <CoverPicker
          title={game.title}
          onPick={(url) => void saveGame(game.id, { cover_url: url })}
          onClose={() => setPicking(false)}
        />
      )}
    </article>
  )
}
