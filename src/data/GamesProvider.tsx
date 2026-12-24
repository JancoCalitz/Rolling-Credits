import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Game, NewGame } from '../types'
import * as api from './games'
import { searchCovers } from './covers'
import { pickBestCover } from './autoCover'

interface GamesState {
  games: Game[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  getGame: (id: string) => Game | undefined
  /** Create when id is undefined, otherwise update. Starts the credits roll when a game becomes finished. */
  saveGame: (id: string | undefined, changes: NewGame | Partial<NewGame>) => Promise<Game>
  removeGame: (id: string) => Promise<void>
  addImported: (games: Game[]) => void
  /** The game whose credits are rolling, if any. */
  rolling: Game | null
  stopRolling: () => void
  /** Replay the credits for a game. */
  playCredits: (game: Game) => void
}

const GamesContext = createContext<GamesState | null>(null)

export function GamesProvider({ children }: { children: ReactNode }) {
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [rolling, setRolling] = useState<Game | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setGames(await api.fetchGames())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  // Automatic covers: every game whose cover_url is null gets RAWG's best match, one at a time.
  // No match stores '' so the game is not looked up again (on any device).
  const inFlight = useRef(new Set<string>())
  const coversUnavailable = useRef(false)
  useEffect(() => {
    if (coversUnavailable.current) return
    const next = games.find((g) => g.cover_url === null && !inFlight.current.has(g.id))
    if (!next) return
    inFlight.current.add(next.id)
    void (async () => {
      try {
        const results = await searchCovers(next.title)
        const cover = pickBestCover(next.title, results) ?? ''
        const saved = await api.updateGame(next.id, { cover_url: cover })
        setGames((list) => list.map((g) => (g.id === saved.id && g.cover_url === null ? { ...g, cover_url: saved.cover_url } : g)))
      } catch {
        // Covers function unreachable: stop for this session and try again next time the app opens.
        coversUnavailable.current = true
        inFlight.current.delete(next.id)
      }
    })()
  }, [games])

  const value = useMemo<GamesState>(() => ({
    games,
    loading,
    error,
    reload,
    getGame: (id) => games.find((g) => g.id === id),
    async saveGame(id, changes) {
      const before = id ? games.find((g) => g.id === id) : undefined
      const saved = id ? await api.updateGame(id, changes) : await api.createGame(changes as NewGame)
      setGames((list) => (id ? list.map((g) => (g.id === id ? saved : g)) : [saved, ...list]))
      if (saved.status === 'finished' && before?.status !== 'finished') setRolling(saved)
      return saved
    },
    async removeGame(id) {
      await api.deleteGame(id)
      setGames((list) => list.filter((g) => g.id !== id))
    },
    addImported: (added) => setGames((list) => [...added, ...list]),
    rolling,
    stopRolling: () => setRolling(null),
    playCredits: (game) => setRolling(game),
  }), [games, loading, error, reload, rolling])

  return <GamesContext.Provider value={value}>{children}</GamesContext.Provider>
}

export function useGames(): GamesState {
  const ctx = useContext(GamesContext)
  if (!ctx) throw new Error('useGames must be used inside GamesProvider')
  return ctx
}
