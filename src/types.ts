export type GameStatus = 'playing' | 'finished' | 'dropped' | 'wishlist'
export type DatePrecision = 'month' | 'day'

/** A row of the `games` table (after the 2026-12-24 migration). */
export interface Game {
  id: string
  user_id: string | null // unused: the app is open, no login
  title: string
  status: GameStatus
  started_on: string | null // ISO date, yyyy-mm-dd
  started_precision: DatePrecision | null
  finished_on: string | null
  finished_precision: DatePrecision | null
  hours: number | null
  fun_rating: number | null
  comment: string | null
  played_with: string | null
  /** null = not looked up yet (gets an automatic cover); '' = deliberately none. */
  cover_url: string | null
  created_at: string
  import_raw: Record<string, unknown> | null
}

/** Fields the client may send when creating a game. */
export type NewGame = Omit<Game, 'id' | 'user_id' | 'created_at'>
