import type { CoverResult } from './covers'

/** Lower-case, drop punctuation and a leading "the", collapse spaces. */
export function normaliseTitle(title: string): string {
  return title
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // accents
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/^the /, '')
    .trim()
}

/**
 * Choose the cover to attach automatically, in this order:
 * 1. a result whose name matches the title (ignoring case and punctuation);
 * 2. if we know roughly when it was played (refYear), a result containing every word of the
 *    title that came out that year or the year before (e.g. "Indiana Jones" started in 2024
 *    picks "Indiana Jones and the Great Circle", not a 2003 game);
 * 3. RAWG's most relevant result.
 * Only results with an image count. Returns null when there is nothing usable.
 */
export function pickBestCover(title: string, results: CoverResult[], refYear?: number | null): string | null {
  const withImage = results.filter((r) => r.image)
  if (withImage.length === 0) return null
  const want = normaliseTitle(title)
  const exact = withImage.find((r) => normaliseTitle(r.name) === want)
  if (exact) return exact.image

  if (refYear) {
    const words = want.split(' ')
    const recent = withImage.find((r) => {
      const year = r.released ? Number(r.released.slice(0, 4)) : NaN
      const name = ` ${normaliseTitle(r.name)} `
      return year >= refYear - 1 && year <= refYear && words.every((w) => name.includes(` ${w} `))
    })
    if (recent) return recent.image
  }
  return withImage[0].image
}

/** The year the game was played, for matching: started, else finished. */
export function playedYear(g: { started_on: string | null; finished_on: string | null }): number | null {
  const d = g.started_on ?? g.finished_on
  return d ? Number(d.slice(0, 4)) : null
}

/**
 * RAWG serves resized images: use a smaller one where a full-size cover is not needed.
 * Other URLs are returned unchanged.
 */
export function sizedCover(url: string, width: 420 | 640): string {
  return url.replace('://media.rawg.io/media/games/', `://media.rawg.io/media/resize/${width}/-/games/`)
}
