import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useGames } from '../data/GamesProvider'
import { GameForm } from './GameForm'

/** Add (no :id) or edit (/game/:id/edit, ?finish=1 to finish). Shared by both layouts. */
export function EditGame() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { getGame, saveGame, loading } = useGames()
  const game = id ? getGame(id) : undefined

  if (id && !game) return <p className="muted page">{loading ? 'Loading…' : 'Game not found.'}</p>

  return (
    <>
      <h2>{game ? (params.get('finish') ? `Finish ${game.title}` : 'Edit game') : 'Add game'}</h2>
      <GameForm
        key={id ?? 'new'}
        game={game}
        finishing={params.get('finish') === '1'}
        onCancel={() => navigate(game ? `/game/${game.id}` : '/')}
        onSave={async (changes) => {
          const saved = await saveGame(game?.id, changes)
          navigate(`/game/${saved.id}`, { replace: true })
        }}
      />
    </>
  )
}
