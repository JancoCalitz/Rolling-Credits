import type { Game, GameStatus } from '../types'

export type StatusFilter = GameStatus | 'all'
export type SortKey = 'date' | 'rating' | 'hours' | 'title' | 'status' | 'started' | 'finished'
export type SortDir = 'asc' | 'desc'

export const STATUS_LABELS: Record<GameStatus, string> = {
  playing: 'Playing',
  finished: 'Finished',
  dropped: 'Dropped',
  wishlist: 'Wishlist',
}

export function filterGames(games: Game[], status: StatusFilter, query: string): Game[] {
  const q = query.trim().toLocaleLowerCase()
  return games.filter(
    (g) =>
      (status === 'all' || g.status === status) &&
      (!q || g.title.toLocaleLowerCase().includes(q) || (g.comment ?? '').toLocaleLowerCase().includes(q)),
  )
}

/** The most recent thing that happened to a game. */
export function lastActivity(g: Game): string {
  return g.finished_on ?? g.started_on ?? g.created_at.slice(0, 10)
}

const STATUS_ORDER: Record<GameStatus, number> = { playing: 0, finished: 1, dropped: 2, wishlist: 3 }

/** Sort a copy. Empty values always go last, whichever the direction. */
export function sortGames(games: Game[], key: SortKey, dir: SortDir): Game[] {
  const value = (g: Game): string | number | null => {
    switch (key) {
      case 'date': return lastActivity(g)
      case 'started': return g.started_on
      case 'finished': return g.finished_on
      case 'rating': return g.fun_rating
      case 'hours': return g.hours
      case 'title': return g.title.toLocaleLowerCase()
      case 'status': return STATUS_ORDER[g.status]
    }
  }
  const sign = dir === 'asc' ? 1 : -1
  return [...games].sort((a, b) => {
    const va = value(a)
    const vb = value(b)
    if (va == null && vb == null) return a.title.localeCompare(b.title)
    if (va == null) return 1
    if (vb == null) return -1
    if (va < vb) return -sign
    if (va > vb) return sign
    return a.title.localeCompare(b.title)
  })
}

/** Today's date in the user's own timezone, as yyyy-mm-dd. */
export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}
