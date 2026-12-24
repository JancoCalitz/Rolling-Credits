import { supabase } from '../lib/supabase'
import type { Game, NewGame } from '../types'

function db() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase.from('games')
}

export async function fetchGames(): Promise<Game[]> {
  const { data, error } = await db().select('*').order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []).map(normalise)
}

export async function fetchTitles(): Promise<string[]> {
  const { data, error } = await db().select('title')
  if (error) throw new Error(error.message)
  return (data ?? []).map((r: { title: string }) => r.title)
}

/** One request: Postgres inserts all rows in one transaction, so a failure saves nothing. */
export async function insertGames(games: NewGame[]): Promise<Game[]> {
  const { data, error } = await db().insert(games).select('*')
  if (error) throw new Error(error.message)
  return (data ?? []).map(normalise)
}

export async function createGame(game: NewGame): Promise<Game> {
  const { data, error } = await db().insert(game).select('*').single()
  if (error) throw new Error(error.message)
  return normalise(data)
}

export async function updateGame(id: string, changes: Partial<NewGame>): Promise<Game> {
  const { data, error } = await db().update(changes).eq('id', id).select('*').single()
  if (error) throw new Error(error.message)
  return normalise(data)
}

export async function deleteGame(id: string): Promise<void> {
  const { error } = await db().delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Postgres numerics may arrive as strings; make them numbers. */
function normalise(row: Record<string, unknown>): Game {
  const num = (v: unknown) => (v == null ? null : Number(v))
  return { ...(row as unknown as Game), hours: num(row.hours), fun_rating: num(row.fun_rating) }
}
