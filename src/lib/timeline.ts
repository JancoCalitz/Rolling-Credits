import type { Game } from '../types'

export interface TimelineItem {
  game: Game
  /** Month numbers (year * 12 + month - 1), inclusive. */
  start: number
  end: number
  lane: number
}

export interface Timeline {
  first: number
  last: number
  items: TimelineItem[]
  lanes: number
}

export const monthNumber = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1
export const monthOf = (n: number) => ({ year: Math.floor(n / 12), month: n % 12 })

/**
 * Lay games out on a month grid: each game spans from its start month to its finish month
 * (playing games run to this month), stacked into as few rows (lanes) as possible.
 * Wishlist games and games without any date are left out.
 */
export function buildTimeline(games: Game[], today: string): Timeline | null {
  const now = monthNumber(today)
  const spans = games
    .filter((g) => g.status !== 'wishlist' && (g.started_on || g.finished_on))
    .map((g) => {
      const start = monthNumber((g.started_on ?? g.finished_on)!)
      let end = g.finished_on ? monthNumber(g.finished_on) : g.status === 'playing' ? Math.max(now, start) : start
      if (end < start) end = start
      return { game: g, start, end }
    })
    .sort((a, b) => a.start - b.start || a.end - b.end || a.game.title.localeCompare(b.game.title))
  if (spans.length === 0) return null

  const laneEnds: number[] = []
  const items = spans.map((s) => {
    let lane = laneEnds.findIndex((end) => end < s.start)
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(s.end) } else laneEnds[lane] = s.end
    return { ...s, lane }
  })
  const first = Math.min(...items.map((i) => i.start)) - 1
  const last = Math.max(now, ...items.map((i) => i.end)) + 1
  return { first, last, items, lanes: laneEnds.length }
}
