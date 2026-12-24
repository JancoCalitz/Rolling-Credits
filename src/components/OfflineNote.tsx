import { useGames } from '../data/GamesProvider'

export function OfflineNote() {
  const { offline, reload } = useGames()
  if (!offline) return null
  return (
    <div className="offline-note" role="status">
      <span>Offline · showing the copy saved on this device. Changes need a connection.</span>
      <button className="btn-small" onClick={() => void reload()}>Retry</button>
    </div>
  )
}
