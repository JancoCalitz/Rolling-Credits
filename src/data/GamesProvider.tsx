import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Game, NewGame } from '../types'
import * as api from './games'
import { searchCovers } from './covers'
import { pickBestCover, playedYear } from './autoCover'
import { milestoneReached, type Milestone } from '../lib/milestones'
import { buzz, HAPTIC } from '../lib/haptics'

interface GamesState {
  games: Game[]
  loading: boolean
  error: string | null
  /** Showing the copy saved on this device because the network failed. */
  offline: boolean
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
  /** A milestone to celebrate (shown once the credits are done). */
  milestone: Milestone | null
  dismissMilestone: () => void
}

const GamesContext = createContext<GamesState | null>(null)

// A copy of the games on this device, so the app opens instantly and works without signal.
const CACHE_KEY = 'rolling-credits:games:v1'

function readCache(): Game[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? (JSON.parse(raw) as Game[]) : null
  } catch {
    return null
  }
}

export function GamesProvider({ children }: { children: ReactNode }) {
  const [cached] = useState(readCache)
  const [games, setGames] = useState<Game[]>(cached ?? [])
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [rolling, setRolling] = useState<Game | null>(null)
  const [milestone, setMilestone] = useState<Milestone | null>(null)
  const loaded = useRef(Boolean(cached))

  const reload = useCallback(async () => {
    if (!loaded.current) setLoading(true)
    try {
      setGames(await api.fetchGames())
      setError(null)
      setOffline(false)
      loaded.current = true
    } catch (e) {
      if (loaded.current) setOffline(true)
      else setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    const onOnline = () => void reload()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [reload])

  useEffect(() => {
    if (!loaded.current) return
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(games))
    } catch {
      // storage full or blocked: the app still works, just not offline
    }
  }, [games])

  // Automatic covers: every game whose cover_url is null gets RAWG's best match, one at a time.
  // No match stores '' so the game is not looked up again (on any device).
  const inFlight = useRef(new Set<string>())
  const coversUnavailable = useRef(false)
  useEffect(() => {
    if (coversUnavailable.current || offline) return
    const next = games.find((g) => g.cover_url === null && !inFlight.current.has(g.id))
    if (!next) return
    inFlight.current.add(next.id)
    void (async () => {
      try {
        const results = await searchCovers(next.title)
        const cover = pickBestCover(next.title, results, playedYear(next)) ?? ''
        const saved = await api.updateGame(next.id, { cover_url: cover })
        setGames((list) => list.map((g) => (g.id === saved.id && g.cover_url === null ? { ...g, cover_url: saved.cover_url } : g)))
      } catch {
        // Covers function unreachable: stop for this session and try again next time the app opens.
        coversUnavailable.current = true
        inFlight.current.delete(next.id)
      }
    })()
  }, [games, offline])

  const value = useMemo<GamesState>(() => ({
    games,
    loading,
    error,
    offline,
    reload,
    getGame: (id) => games.find((g) => g.id === id),
    async saveGame(id, changes) {
      const before = id ? games.find((g) => g.id === id) : undefined
      const saved = id ? await api.updateGame(id, changes) : await api.createGame(changes as NewGame)
      const after = id ? games.map((g) => (g.id === id ? saved : g)) : [saved, ...games]
      setGames(after)
      if (saved.status === 'finished' && before?.status !== 'finished') {
        setRolling(saved)
        buzz(HAPTIC.finish)
      }
      const reached = milestoneReached(games, after)
      if (reached) setMilestone(reached)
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
    milestone,
    dismissMilestone: () => setMilestone(null),
  }), [games, loading, error, offline, reload, rolling, milestone])

  return <GamesContext.Provider value={value}>{children}</GamesContext.Provider>
}

export function useGames(): GamesState {
  const ctx = useContext(GamesContext)
  if (!ctx) throw new Error('useGames must be used inside GamesProvider')
  return ctx
}
