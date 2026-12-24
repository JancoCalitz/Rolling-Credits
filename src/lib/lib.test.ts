import { describe, expect, it } from 'vitest'
import { parseHours, formatHours } from './hours'
import { formatGameDate } from './dates'
import { filterGames, sortGames, todayIso } from './shelf'
import { longest, perYear, topRated, totals } from './stats'
import type { Game } from '../types'

describe('parseHours', () => {
  it.each([
    ['68.5', 68.5],
    ['68,5', 68.5],
    ['68:34', 68.57],
    ['68:30:00', 68.5],
    ['0:45', 0.75],
    ['  12 ', 12],
    ['', null],
  ])('%s -> %s', (input, expected) => expect(parseHours(input)).toBe(expected))

  it.each(['abc', '68:75', '68:5', '-3', '1:2:3:4'])('%s is invalid', (input) =>
    expect(parseHours(input)).toBeNaN())

  it('formats hours', () => {
    expect(formatHours(68.57)).toBe('68.6 h')
    expect(formatHours(null)).toBe('')
  })
})

describe('formatGameDate', () => {
  it('shows month and year for month precision', () => expect(formatGameDate('2023-12-01', 'month')).toBe('December 2023'))
  it('shows the day for day precision', () => expect(formatGameDate('2026-04-02', 'day')).toBe('2 April 2026'))
  it('is empty without a date', () => expect(formatGameDate(null, 'day')).toBe(''))
})

const game = (over: Partial<Game>): Game => ({
  id: over.title ?? 'x', user_id: null, title: 'x', status: 'finished',
  started_on: null, started_precision: null, finished_on: null, finished_precision: null,
  hours: null, fun_rating: null, comment: null, played_with: null, cover_url: null,
  created_at: '2026-12-24T10:00:00Z', import_raw: null, ...over,
})

const games = [
  game({ title: 'Skyrim', hours: 72.5, fun_rating: 8, finished_on: '2025-04-01' }),
  game({ title: 'Nine Sols', hours: 34, fun_rating: 10, finished_on: '2024-12-01', comment: 'Loved it' }),
  game({ title: 'Cuphead', status: 'playing', started_on: '2025-12-01' }),
  game({ title: 'Odyssey', status: 'wishlist' }),
]

describe('shelf', () => {
  it('filters by status and searches titles and comments', () => {
    expect(filterGames(games, 'playing', '').map((g) => g.title)).toEqual(['Cuphead'])
    expect(filterGames(games, 'all', 'loved').map((g) => g.title)).toEqual(['Nine Sols'])
  })
  it('sorts by rating with blanks last in both directions', () => {
    expect(sortGames(games, 'rating', 'desc').map((g) => g.title)).toEqual(['Nine Sols', 'Skyrim', 'Cuphead', 'Odyssey'])
    expect(sortGames(games, 'rating', 'asc').map((g) => g.title)).toEqual(['Skyrim', 'Nine Sols', 'Cuphead', 'Odyssey'])
  })
  it('sorts by latest activity', () => {
    expect(sortGames(games, 'date', 'desc')[0].title).toBe('Odyssey') // added today, no dates
    expect(sortGames(games, 'date', 'desc')[1].title).toBe('Cuphead')
  })
  it('gives today in local time', () => expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05'))
})

describe('stats', () => {
  it('groups finished games per year', () => {
    expect(perYear(games)).toEqual([
      { year: 2024, games: 1, hours: 34 },
      { year: 2025, games: 1, hours: 72.5 },
    ])
  })
  it('ranks top rated and longest', () => {
    expect(topRated(games).map((g) => g.title)).toEqual(['Nine Sols', 'Skyrim'])
    expect(longest(games).map((g) => g.title)).toEqual(['Skyrim', 'Nine Sols'])
  })
  it('totals', () => expect(totals(games)).toEqual({ games: 4, finished: 2, hours: 106.5, averageRating: 9 }))
})
