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
 * Choose the cover to attach automatically: a result whose name matches the title
 * (ignoring case and punctuation), otherwise RAWG's most relevant result.
 * Only results with an image count. Returns null when there is nothing usable.
 */
export function pickBestCover(title: string, results: CoverResult[]): string | null {
  const withImage = results.filter((r) => r.image)
  if (withImage.length === 0) return null
  const want = normaliseTitle(title)
  const exact = withImage.find((r) => normaliseTitle(r.name) === want)
  return (exact ?? withImage[0]).image
}
