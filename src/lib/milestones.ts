import type { Game } from '../types'

export interface Milestone {
  id: string
  title: string
  detail: string
  icon: string
}

const FINISHED = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500]
const HOURS = [50, 100, 200, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000]
const PERFECT = [1, 3, 5, 10, 15, 20, 25]

function finished(games: Game[]) { return games.filter((g) => g.status === 'finished').length }
function hours(games: Game[]) { return games.reduce((s, g) => s + (g.hours ?? 0), 0) }
function perfect(games: Game[]) { return games.filter((g) => g.fun_rating === 10).length }

function crossed(steps: number[], before: number, after: number): number | null {
  const hit = steps.filter((s) => before < s && after >= s)
  return hit.length ? hit[hit.length - 1] : null
}

/** The milestone a single change just reached, if any (the most impressive one wins). */
export function milestoneReached(before: Game[], after: Game[]): Milestone | null {
  const f = crossed(FINISHED, finished(before), finished(after))
  if (f) return { id: `finished-${f}`, icon: '🏆', title: `${f} games finished`, detail: `That's ${f} sets of credits rolled.` }
  const h = crossed(HOURS, hours(before), hours(after))
  if (h) return { id: `hours-${h}`, icon: '⏱', title: `${h.toLocaleString()} hours logged`, detail: `About ${Math.round(h / 24)} days of play, all in one journal.` }
  const p = crossed(PERFECT, perfect(before), perfect(after))
  if (p) {
    return p === 1
      ? { id: 'perfect-1', icon: '✦', title: 'First perfect 10', detail: 'A new member of the Hall of Fame.' }
      : { id: `perfect-${p}`, icon: '✦', title: `${p} perfect 10s`, detail: 'The Hall of Fame is filling up.' }
  }
  return null
}
