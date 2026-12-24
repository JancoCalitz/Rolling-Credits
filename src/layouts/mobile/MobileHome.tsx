import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useGames } from '../../data/GamesProvider'
import { filterGames, sortGames } from '../../lib/shelf'
import { useShelfState } from '../../lib/useShelfState'
import { ShelfControls } from '../../components/ShelfControls'
import { Cover } from '../../components/Cover'
import { ErrorNote, Rating } from '../../components/bits'
import type { Game } from '../../types'

function Card({ game, index }: { game: Game; index: number }) {
  return (
    <Link to={`/game/${game.id}`} viewTransition className="m-card rise" style={{ '--i': index } as CSSProperties}>
      <Cover game={game} transition showPlaying />
      {game.cover_url && <span className="m-card-title">{game.title}</span>}
      <Rating value={game.fun_rating} />
    </Link>
  )
}

export function MobileHome() {
  const { games, loading, error, reload } = useGames()
  const [shelf, setShelf] = useShelfState()

  const browsing = shelf.status === 'all' && !shelf.query.trim()
  const playing = games.filter((g) => g.status === 'playing')
  const list = sortGames(
    filterGames(browsing ? games.filter((g) => g.status !== 'playing') : games, shelf.status, shelf.query),
    shelf.sort,
    shelf.dir,
  )

  return (
    <section className="page m-home">
      {error && <ErrorNote message={error} onRetry={reload} />}

      {browsing && playing.length > 0 && (
        <>
          <h2 className="section-title">Currently playing</h2>
          <div className="m-playing">
            {playing.map((g, i) => <Card key={g.id} game={g} index={i} />)}
          </div>
        </>
      )}

      <h2 className="section-title">Shelf</h2>
      <ShelfControls state={shelf} onChange={setShelf} />

      {loading && games.length === 0 ? (
        <p className="muted">Loading…</p>
      ) : list.length === 0 ? (
        <Empty hasGames={games.length > 0} />
      ) : (
        <div className="m-grid">
          {list.map((g, i) => <Card key={g.id} game={g} index={i + playing.length} />)}
        </div>
      )}
    </section>
  )
}

export function Empty({ hasGames }: { hasGames: boolean }) {
  if (hasGames) return <p className="muted">No games match.</p>
  return (
    <div className="empty">
      <p>Your shelf is empty.</p>
      <div className="stack">
        <Link className="btn-primary" to="/add">Add a game</Link>
        <Link className="btn-ghost" to="/import">Import from Excel</Link>
      </div>
    </div>
  )
}
