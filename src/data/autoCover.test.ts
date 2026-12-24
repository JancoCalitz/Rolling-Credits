import { describe, expect, it } from 'vitest'
import { normaliseTitle, pickBestCover, sizedCover } from './autoCover'

const r = (id: number, name: string, image: string | null = `img${id}`) => ({ id, name, released: null, image })

describe('auto cover', () => {
  it('normalises titles', () => {
    expect(normaliseTitle('Clair Obscur: Expedition 33')).toBe('clair obscur expedition 33')
    expect(normaliseTitle("Assassin's Creed® Odyssey")).toBe('assassin s creed odyssey')
    expect(normaliseTitle('The Witcher 3')).toBe('witcher 3')
  })
  it('prefers an exact title match over relevance order', () => {
    expect(pickBestCover('Hollow Knight', [r(1, 'Hollow Knight: Silksong'), r(2, 'Hollow Knight')])).toBe('img2')
  })
  it('falls back to the most relevant result', () => {
    expect(pickBestCover('Skyrim', [r(1, 'The Elder Scrolls V: Skyrim'), r(2, 'Skyrim VR')])).toBe('img1')
  })
  it('ignores results without an image', () => {
    expect(pickBestCover('Nine Sols', [r(1, 'Nine Sols', null), r(2, 'Nine Sols Demo')])).toBe('img2')
    expect(pickBestCover('X', [r(1, 'X', null)])).toBeNull()
    expect(pickBestCover('X', [])).toBeNull()
  })
})

describe('auto cover with play year', () => {
  const rel = (id: number, name: string, released: string) => ({ id, name, released, image: `img${id}` })
  const indy = [
    rel(1, "Indiana Jones and the Emperor's Tomb", '2003-02-24'),
    rel(2, 'Indiana Jones and the Great Circle', '2024-12-09'),
    rel(3, 'Indiana Jones and the Fate of Atlantis', '1992-06-01'),
  ]
  it('prefers a game released around when it was played', () => {
    expect(pickBestCover('Indiana Jones', indy, 2024)).toBe('img2')
    expect(pickBestCover('Indiana Jones', indy, 2025)).toBe('img2')
  })
  it('falls back to relevance when nothing is that recent', () => {
    expect(pickBestCover('Indiana Jones', indy, 2015)).toBe('img1')
    expect(pickBestCover('Indiana Jones', indy, null)).toBe('img1')
  })
  it('still prefers an exact title match', () => {
    expect(pickBestCover('Skyrim', [rel(1, 'The Elder Scrolls V: Skyrim', '2011-11-11'), rel(2, 'Skyrim', '2011-11-11')], 2025)).toBe('img2')
  })
  it('requires every word of the title for the year rule', () => {
    expect(pickBestCover('Indiana Jones', [rel(1, 'Lego Indiana Jones', '2008-06-03'), rel(2, 'Jones Saga', '2024-01-01')], 2024)).toBe('img1')
  })
})

describe('sizedCover', () => {
  it('rewrites RAWG game images to a resized version', () => {
    expect(sizedCover('https://media.rawg.io/media/games/cee/x.jpg', 420)).toBe('https://media.rawg.io/media/resize/420/-/games/cee/x.jpg')
    expect(sizedCover('https://example.com/a.jpg', 420)).toBe('https://example.com/a.jpg')
  })
})
