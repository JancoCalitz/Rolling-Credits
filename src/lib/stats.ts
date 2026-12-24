import type { Game } from '../types'

export interface YearStats {
  year: number
  games: number
  hours: number
}

/** Finished games and their hours, grouped by the year they were finished. */
export function perYear(games: Game[]): YearStats[] {
  const byYear = new Map<number, YearStats>()
  for (const g of games) {
    if (g.status !== 'finished' || !g.finished_on) continue
    const year = Number(g.finished_on.slice(0, 4))
    const s = byYear.get(year) ?? { year, games: 0, hours: 0 }
    s.games += 1
    s.hours += g.hours ?? 0
    byYear.set(year, s)
  }
  return [...byYear.values()]
    .map((s) => ({ ...s, hours: Math.round(s.hours * 10) / 10 }))
    .sort((a, b) => a.year - b.year)
}

export function topRated(games: Game[], n = 5): Game[] {
  return games
    .filter((g) => g.fun_rating != null)
    .sort((a, b) => b.fun_rating! - a.fun_rating! || (b.hours ?? 0) - (a.hours ?? 0))
    .slice(0, n)
}

export function longest(games: Game[], n = 5): Game[] {
  return games
    .filter((g) => g.hours != null)
    .sort((a, b) => b.hours! - a.hours!)
    .slice(0, n)
}

export function totals(games: Game[]) {
  const withHours = games.filter((g) => g.hours != null)
  const rated = games.filter((g) => g.fun_rating != null)
  return {
    games: games.length,
    finished: games.filter((g) => g.status === 'finished').length,
    hours: Math.round(withHours.reduce((s, g) => s + g.hours!, 0) * 10) / 10,
    averageRating: rated.length
      ? Math.round((rated.reduce((s, g) => s + g.fun_rating!, 0) / rated.length) * 10) / 10
      : null,
  }
}
