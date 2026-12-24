import { describe, expect, it } from 'vitest'
import { isStaleBuildError } from './lazyPage'

describe('isStaleBuildError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://x/assets/Stats-Ctocccaf.js', // Chrome / Edge
    'Importing a module script failed.', // Safari
    'error loading dynamically imported module: https://x/a.js', // Firefox
  ])('recognises %s', (msg) => expect(isStaleBuildError(new TypeError(msg))).toBe(true))
  it('ignores other errors', () => expect(isStaleBuildError(new Error('Network down'))).toBe(false))
})
