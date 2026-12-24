import { describe, expect, it } from 'vitest'
import { normaliseTitle, pickBestCover } from './autoCover'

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
