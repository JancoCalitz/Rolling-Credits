import { useNavigate, useParams } from 'react-router-dom'
import { useGames } from '../../data/GamesProvider'
import { GameDetails } from '../../components/GameDetails'
import { EditGame } from '../../components/EditGame'

function BackBar({ to }: { to?: string }) {
  const navigate = useNavigate()
  return (
    <button className="m-back" onClick={() => (to ? navigate(to, { viewTransition: true }) : navigate(-1))}>
      ‹ Back
    </button>
  )
}

export function MobileGamePage() {
  const { id } = useParams()
  const { getGame, loading } = useGames()
  const navigate = useNavigate()
  const game = id ? getGame(id) : undefined
  return (
    <section className="page m-full">
      <BackBar to="/" />
      {game ? (
        <GameDetails game={game} onDeleted={() => navigate('/', { replace: true })} />
      ) : (
        <p className="muted">{loading ? 'Loading…' : 'Game not found.'}</p>
      )}
    </section>
  )
}

export function MobileEditPage() {
  return (
    <section className="page m-full">
      <BackBar />
      <EditGame />
    </section>
  )
}
