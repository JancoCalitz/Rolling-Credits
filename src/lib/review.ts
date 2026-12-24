import type { Game } from '../types'

export interface YearReview {
  year: number
  /** Games finished that year, in the order they were finished. */
  games: Game[]
  hours: number
  /** How many of those games have hours recorded. */
  timed: number
  top: Game | null
  longest: Game | null
  averageRating: number | null
  /** Finished games ranked by rating (unrated last). */
  ranked: Game[]
}

/** Years with at least one finished game, newest first. */
export function reviewYears(games: Game[]): number[] {
  const years = new Set<number>()
  for (const g of games) if (g.status === 'finished' && g.finished_on) years.add(Number(g.finished_on.slice(0, 4)))
  return [...years].sort((a, b) => b - a)
}

export function buildReview(all: Game[], year: number): YearReview {
  const games = all
    .filter((g) => g.status === 'finished' && g.finished_on?.startsWith(`${year}-`))
    .sort((a, b) => a.finished_on!.localeCompare(b.finished_on!) || a.title.localeCompare(b.title))
  const timed = games.filter((g) => g.hours != null)
  const rated = games.filter((g) => g.fun_rating != null)
  const ranked = [...games].sort(
    (a, b) => (b.fun_rating ?? -1) - (a.fun_rating ?? -1) || (b.hours ?? 0) - (a.hours ?? 0) || a.title.localeCompare(b.title),
  )
  return {
    year,
    games,
    hours: Math.round(timed.reduce((s, g) => s + g.hours!, 0) * 10) / 10,
    timed: timed.length,
    top: rated.length ? ranked[0] : null,
    longest: timed.length ? [...timed].sort((a, b) => b.hours! - a.hours!)[0] : null,
    averageRating: rated.length ? Math.round((rated.reduce((s, g) => s + g.fun_rating!, 0) / rated.length) * 10) / 10 : null,
    ranked,
  }
}
