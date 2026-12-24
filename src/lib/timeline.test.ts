import { describe, expect, it } from 'vitest'
import { buildTimeline, monthNumber } from './timeline'
import type { Game } from '../types'

const g = (over: Partial<Game>): Game => ({
  id: over.title ?? 'x', user_id: null, title: 'x', status: 'finished',
  started_on: null, started_precision: null, finished_on: null, finished_precision: null,
  hours: null, fun_rating: null, comment: null, played_with: null, cover_url: null,
  created_at: '', import_raw: null, ...over,
})

describe('timeline', () => {
  const t = buildTimeline([
    g({ title: 'A', started_on: '2024-12-01', finished_on: '2025-02-01' }),
    g({ title: 'B', started_on: '2025-01-01', finished_on: '2025-01-01' }),
    g({ title: 'C', started_on: '2025-03-01', finished_on: '2025-03-01' }),
    g({ title: 'Playing', status: 'playing', started_on: '2025-12-01' }),
    g({ title: 'Wish', status: 'wishlist' }),
  ], '2026-02-10')!

  it('spans start to finish, playing games up to this month', () => {
    const play = t.items.find((i) => i.game.title === 'Playing')!
    expect([play.start, play.end]).toEqual([monthNumber('2025-12-01'), monthNumber('2026-02-01')])
  })
  it('stacks overlapping games into separate lanes and reuses free lanes', () => {
    const lane = (title: string) => t.items.find((i) => i.game.title === title)!.lane
    expect([lane('A'), lane('B'), lane('C')]).toEqual([0, 1, 0])
    expect(t.lanes).toBe(2)
  })
  it('leaves out wishlist games and pads the range by a month', () => {
    expect(t.items.some((i) => i.game.title === 'Wish')).toBe(false)
    expect(t.first).toBe(monthNumber('2024-11-01'))
    expect(t.last).toBe(monthNumber('2026-03-01'))
  })
  it('returns null when nothing has dates', () => expect(buildTimeline([g({})], '2026-01-01')).toBeNull())
})
