import { lazy, type ComponentType } from 'react'

const KEY = 'rolling-credits:reloaded-for-update'

/** True for the errors browsers give when a code file from an older deploy no longer exists. */
export function isStaleBuildError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '')
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk/i.test(msg)
}

/**
 * After a new version is deployed, an open app may ask for page files that were replaced.
 * Reload once to pick up the new version (guarded so it can never loop).
 */
export function reloadForUpdate(): boolean {
  const last = Number(sessionStorage.getItem(KEY) ?? 0)
  if (Date.now() - last < 30_000) return false
  sessionStorage.setItem(KEY, String(Date.now()))
  window.location.reload()
  return true
}

/** React.lazy that recovers from stale-build errors by reloading once. */
export function lazyPage<T extends ComponentType<object>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((error: unknown) => {
      if (isStaleBuildError(error) && reloadForUpdate()) {
        return new Promise<{ default: T }>(() => {}) // the page is reloading
      }
      throw error
    }),
  )
}
