import { useEffect, useRef, useState, type FormEvent } from 'react'
import { searchCovers, type CoverResult } from '../data/covers'
import { RawgCredit } from './bits'

interface Props {
  title: string
  onPick: (url: string) => void
  onClose: () => void
}

/**
 * Search RAWG and let the user choose. The search text starts as the title but can be
 * changed freely without renaming the game. Nothing is attached until the user picks.
 */
export function CoverPicker({ title, onPick, onClose }: Props) {
  const [query, setQuery] = useState(title)
  const [results, setResults] = useState<CoverResult[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  async function run(q: string) {
    if (!q.trim()) return
    setBusy(true)
    setError(null)
    try {
      setResults(await searchCovers(q.trim()))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    dialog.current?.showModal()
    void run(title)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void run(query)
  }

  return (
    <dialog ref={dialog} className="sheet" onClose={onClose} aria-label="Choose cover art">
      <div className="sheet-head">
        <h2>Choose cover</h2>
        <button type="button" className="btn-ghost" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <form className="search-row" onSubmit={onSubmit}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search text (does not rename the game)"
          placeholder="Search RAWG"
        />
        <button className="btn-primary" type="submit" disabled={busy}>Search</button>
      </form>
      <p className="muted small">Changing the search text does not rename the game.</p>
      {error && <p className="error">{error}</p>}
      {busy && <p className="muted">Searching…</p>}
      {results && !busy && results.length === 0 && <p className="muted">No matches. Try a shorter or different spelling.</p>}
      {results && results.length > 0 && (
        <ul className="pick-grid">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="pick"
                disabled={!r.image}
                onClick={() => { onPick(r.image!); dialog.current?.close() }}
              >
                {r.image ? <img src={r.image} alt="" loading="lazy" /> : <span className="cover title-card"><span>No image</span></span>}
                <span className="pick-name">{r.name}</span>
                {r.released && <span className="muted small">{r.released.slice(0, 4)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <RawgCredit />
    </dialog>
  )
}
