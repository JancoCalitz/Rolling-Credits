import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useGames } from '../../data/GamesProvider'
import { filterGames, sortGames, type SortKey } from '../../lib/shelf'
import { useShelfState } from '../../lib/useShelfState'
import { formatGameDate } from '../../lib/dates'
import { formatHours } from '../../lib/hours'
import { ShelfControls } from '../../components/ShelfControls'
import { Cover } from '../../components/Cover'
import { ErrorNote, Rating, StatusBadge } from '../../components/bits'
import { GameDetails } from '../../components/GameDetails'
import { EditGame } from '../../components/EditGame'
import { Empty } from '../mobile/MobileHome'
import { NowPlaying } from '../../components/NowPlaying'
import { PlayNext } from '../../components/PlayNext'
import type { Game } from '../../types'

type View = 'grid' | 'table'
const VIEW_KEY = 'rolling-credits:view'

function Tile({ game, selected, index }: { game: Game; selected: boolean; index: number }) {
  return (
    <Link
      to={`/game/${game.id}`}
      viewTransition
      className={`d-tile rise ${selected ? 'is-selected' : ''}`}
      style={{ '--i': index } as CSSProperties}
      aria-current={selected || undefined}
    >
      {/* The selected game's cover is in the side panel, so only one element carries its transition name. */}
      <Cover game={game} transition={!selected} tilt showPlaying />
      {game.cover_url && <span className="d-tile-title">{game.title}</span>}
      <span className="d-tile-meta">
        <Rating value={game.fun_rating} />
        {game.hours != null && <span className="muted small">{formatHours(game.hours)}</span>}
      </span>
    </Link>
  )
}

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'title', label: 'Title' },
  { key: 'status', label: 'Status' },
  { key: 'started', label: 'Started' },
  { key: 'finished', label: 'Finished' },
  { key: 'hours', label: 'Hours', numeric: true },
  { key: 'rating', label: 'Rating', numeric: true },
]

export function DesktopHome() {
  const { id } = useParams()
  const editing = useLocation().pathname.endsWith('/edit')
  const navigate = useNavigate()
  const { games, loading, error, reload, getGame } = useGames()
  const [shelf, setShelf] = useShelfState()
  const [view, setView] = useState<View>(() => (localStorage.getItem(VIEW_KEY) as View) || 'grid')
  useEffect(() => localStorage.setItem(VIEW_KEY, view), [view])

  const selected = id ? getGame(id) : undefined
  const browsing = view === 'grid' && shelf.status === 'all' && !shelf.query.trim()
  const playing = games.filter((g) => g.status === 'playing')
  const list = sortGames(
    filterGames(browsing ? games.filter((g) => g.status !== 'playing') : games, shelf.status, shelf.query),
    shelf.sort,
    shelf.dir,
  )

  function sortBy(key: SortKey) {
    if (shelf.sort === key) setShelf({ ...shelf, dir: shelf.dir === 'asc' ? 'desc' : 'asc' })
    else setShelf({ ...shelf, sort: key, dir: key === 'title' || key === 'status' ? 'asc' : 'desc' })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && id && !editing && !document.querySelector('dialog[open]')) navigate('/', { viewTransition: true })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [id, editing, navigate])

  return (
    <div className={`d-home ${id ? 'has-panel' : ''}`}>
      <section className="page d-main">
        <div className="d-toolbar">
          <h2>Your games</h2>
          <div className="view-toggle" role="group" aria-label="View">
            <button className={`chip ${view === 'grid' ? 'chip-on' : ''}`} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid</button>
            <button className={`chip ${view === 'table' ? 'chip-on' : ''}`} aria-pressed={view === 'table'} onClick={() => setView('table')}>Table</button>
          </div>
        </div>
        <ShelfControls state={shelf} onChange={setShelf} />
        {error && <ErrorNote message={error} onRetry={reload} />}

        {loading && games.length === 0 ? (
          <p className="muted">Loading…</p>
        ) : games.length === 0 ? (
          <Empty hasGames={false} />
        ) : view === 'grid' ? (
          <>
            {browsing && (
              <>
                {/* The selected game's cover is in the side panel: keep one element per transition name. */}
                <NowPlaying games={playing.filter((g) => g.id !== id)} />
                <PlayNext games={games} />
                <h3 className="section-title">Shelf</h3>
              </>
            )}
            {list.length === 0 ? <Empty hasGames /> : (
              <div className="d-grid">
                {list.map((g, i) => <Tile key={g.id} game={g} index={i} selected={g.id === id} />)}
              </div>
            )}
          </>
        ) : list.length === 0 ? <Empty hasGames /> : (
          <table className="d-table">
            <thead>
              <tr>
                <th aria-hidden="true" />
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    className={c.numeric ? 'num' : ''}
                    aria-sort={shelf.sort === c.key ? (shelf.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button className="th-sort" onClick={() => sortBy(c.key)}>
                      {c.label}
                      <span aria-hidden="true">{shelf.sort === c.key ? (shelf.dir === 'asc' ? ' ↑' : ' ↓') : ''}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((g) => (
                <tr key={g.id} className={g.id === id ? 'is-selected' : ''} onClick={() => navigate(`/game/${g.id}`)}>
                  <td className="thumb-cell"><Cover game={g} size="thumb" /></td>
                  <td><Link to={`/game/${g.id}`} onClick={(e) => e.stopPropagation()}>{g.title}</Link></td>
                  <td><StatusBadge status={g.status} /></td>
                  <td>{formatGameDate(g.started_on, g.started_precision)}</td>
                  <td>{formatGameDate(g.finished_on, g.finished_precision)}</td>
                  <td className="num">{g.hours ?? ''}</td>
                  <td className="num">{g.fun_rating ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {id && (
        <aside className="d-panel" aria-label={selected ? `${selected.title} details` : 'Game details'}>
          <button className="btn-ghost d-panel-close" onClick={() => navigate('/', { viewTransition: true })} aria-label="Close panel">✕</button>
          {editing ? (
            <EditGame />
          ) : selected ? (
            <GameDetails game={selected} onDeleted={() => navigate('/', { replace: true })} />
          ) : (
            <p className="muted">{loading ? 'Loading…' : 'Game not found.'}</p>
          )}
        </aside>
      )}
    </div>
  )
}

export function DesktopAddPage() {
  return (
    <section className="page d-narrow">
      <EditGame />
    </section>
  )
}

