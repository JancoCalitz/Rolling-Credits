import { describe, expect, it } from 'vitest'
import { buildReview, reviewYears } from './review'
import type { Game } from '../types'

const game = (over: Partial<Game>): Game => ({
  id: over.title ?? 'x', user_id: null, title: 'x', status: 'finished',
  started_on: null, started_precision: null, finished_on: null, finished_precision: null,
  hours: null, fun_rating: null, comment: null, played_with: null, cover_url: null,
  created_at: '2026-01-01T00:00:00Z', import_raw: null, ...over,
})

const games = [
  game({ title: 'Nine Sols', finished_on: '2024-12-01', hours: 34, fun_rating: 10 }),
  game({ title: 'Skyrim', finished_on: '2025-04-01', hours: 72.5, fun_rating: 8 }),
  game({ title: 'Hollow Knight', finished_on: '2025-06-01', hours: 55, fun_rating: 10 }),
  game({ title: 'Silksong', finished_on: '2025-12-01', fun_rating: 10 }),
  game({ title: 'Donut County', finished_on: '2025-03-01', hours: 2.5, fun_rating: 7 }),
  game({ title: 'Cuphead', status: 'playing', started_on: '2025-12-01' }),
]

describe('year in review', () => {
  it('lists years with finished games, newest first', () => expect(reviewYears(games)).toEqual([2025, 2024]))

  it('summarises a year', () => {
    const r = buildReview(games, 2025)
    expect(r.games.map((g) => g.title)).toEqual(['Donut County', 'Skyrim', 'Hollow Knight', 'Silksong'])
    expect(r.hours).toBe(130)
    expect(r.timed).toBe(3)
    expect(r.top?.title).toBe('Hollow Knight') // tied 10s: more hours wins
    expect(r.longest?.title).toBe('Skyrim')
    expect(r.averageRating).toBe(8.8)
  })

  it('handles a year with nothing rated or timed', () => {
    const r = buildReview([game({ title: 'A', finished_on: '2023-05-01' })], 2023)
    expect(r.top).toBeNull()
    expect(r.longest).toBeNull()
    expect(r.averageRating).toBeNull()
  })
})
