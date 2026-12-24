import { describe, expect, it } from 'vitest'
import { milestoneReached } from './milestones'
import type { Game } from '../types'

const g = (over: Partial<Game>): Game => ({
  id: Math.random().toString(), user_id: null, title: 'x', status: 'finished',
  started_on: null, started_precision: null, finished_on: null, finished_precision: null,
  hours: null, fun_rating: null, comment: null, played_with: null, cover_url: null,
  created_at: '', import_raw: null, ...over,
})

describe('milestones', () => {
  it('celebrates the 10th finished game', () => {
    const before = Array.from({ length: 9 }, () => g({}))
    expect(milestoneReached(before, [...before, g({})])?.title).toBe('10 games finished')
  })
  it('celebrates crossing an hours mark', () => {
    expect(milestoneReached([g({ status: 'playing', hours: 480 })], [g({ status: 'playing', hours: 520 })])?.id).toBe('hours-500')
  })
  it('celebrates the first perfect 10', () => {
    expect(milestoneReached([g({ status: 'playing' })], [g({ status: 'playing', fun_rating: 10 })])?.id).toBe('perfect-1')
  })
  it('stays quiet otherwise', () => {
    expect(milestoneReached([g({})], [g({}), g({ status: 'wishlist' })])).toBeNull()
  })
})
