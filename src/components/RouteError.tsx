import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router-dom'
import { isStaleBuildError, reloadForUpdate } from '../lib/lazyPage'

/** Friendly error screen for any route. Stale-build errors reload to the new version. */
export function RouteError() {
  const error = useRouteError()
  const stale = isStaleBuildError(error)

  useEffect(() => {
    if (stale) reloadForUpdate()
  }, [stale])

  return (
    <main className="center-page">
      <div className="card">
        <h1 className="brand">Rolling <span>Credits</span></h1>
        {stale ? (
          <p>A new version of the app is available.</p>
        ) : (
          <>
            <p>Something went wrong on this page.</p>
            <p className="muted small">{error instanceof Error ? error.message : String(error)}</p>
          </>
        )}
        <button className="btn-primary" onClick={() => window.location.reload()}>Reload</button>
        <Link className="btn-ghost" to="/" onClick={() => window.location.assign(`${import.meta.env.BASE_URL}#/`)}>Go home</Link>
      </div>
    </main>
  )
}
