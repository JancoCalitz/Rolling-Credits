import { useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { parseWorkbook, type ImportRow } from '../import/parseWorkbook'
import { planImport, type ImportPlan } from '../import/planImport'
import { fetchTitles, insertGames } from '../data/games'
import { useGames } from '../data/GamesProvider'
import { formatGameDate } from '../lib/dates'
import { formatHours } from '../lib/hours'
import { STATUS_LABELS } from '../lib/shelf'

type Phase =
  | { kind: 'idle' }
  | { kind: 'reading' }
  | { kind: 'preview'; fileName: string; rows: ImportRow[]; fileErrors: string[]; plan: ImportPlan }
  | { kind: 'saving' }
  | { kind: 'done'; saved: number; skipped: ImportPlan['skipped'] }
  | { kind: 'failed'; message: string }

export default function ImportPage() {
  const { addImported } = useGames()
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [lastPreview, setLastPreview] = useState<Extract<Phase, { kind: 'preview' }> | null>(null)

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhase({ kind: 'reading' })
    try {
      const { rows, errors } = parseWorkbook(new Uint8Array(await file.arrayBuffer()))
      const plan = planImport(rows, await fetchTitles())
      const preview = { kind: 'preview' as const, fileName: file.name, rows, fileErrors: errors, plan }
      setLastPreview(preview)
      setPhase(preview)
    } catch (err) {
      setPhase({ kind: 'failed', message: `Could not read the file: ${(err as Error).message}` })
    }
  }

  async function onSave() {
    if (phase.kind !== 'preview') return
    const { plan } = phase
    setPhase({ kind: 'saving' })
    try {
      const saved = await insertGames(plan.toInsert.map((r) => r.game))
      addImported(saved)
      setPhase({ kind: 'done', saved: saved.length, skipped: plan.skipped })
    } catch (err) {
      setPhase({ kind: 'failed', message: `Nothing was saved. ${(err as Error).message}` })
    }
  }

  return (
    <section className="page import-page">
      <h2>Import from Excel</h2>
      <p className="muted">
        Choose the game log (.xlsx). You will see every row before anything is saved. Games already in
        your journal are skipped, never overwritten.
      </p>

      <label className="file-pick btn-primary">
        {phase.kind === 'preview' ? 'Choose a different file' : 'Choose .xlsx file'}
        <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={onFile} hidden />
      </label>

      {phase.kind === 'reading' && <p className="muted">Reading…</p>}
      {phase.kind === 'saving' && <p className="muted">Saving…</p>}
      {phase.kind === 'failed' && (
        <div className="error-note" role="alert">
          <p className="error">{phase.message}</p>
          {lastPreview && <button className="btn-ghost" onClick={() => setPhase(lastPreview)}>Back to preview</button>}
        </div>
      )}

      {phase.kind === 'done' && (
        <div className="import-done">
          <p><strong>{phase.saved}</strong> {phase.saved === 1 ? 'game' : 'games'} saved.</p>
          <SkippedList skipped={phase.skipped} />
          <Link className="btn-primary" to="/">Go to your shelf</Link>
        </div>
      )}

      {phase.kind === 'preview' && <Preview phase={phase} onSave={onSave} />}
    </section>
  )
}

function Preview({ phase, onSave }: { phase: Extract<Phase, { kind: 'preview' }>; onSave: () => void }) {
  const { rows, plan, fileErrors, fileName } = phase
  const inserting = new Set(plan.toInsert)
  const hours = plan.toInsert.reduce((s, r) => s + (r.game.hours ?? 0), 0)
  const counts = (['finished', 'playing', 'dropped', 'wishlist'] as const)
    .map((s) => [s, plan.toInsert.filter((r) => r.game.status === s).length] as const)
    .filter(([, n]) => n > 0)
  const warningCount = rows.reduce((n, r) => n + r.warnings.length, 0)

  return (
    <>
      <div className="import-summary">
        <p className="small muted">{fileName} · {rows.length} rows with a title</p>
        <p>
          <strong>{plan.toInsert.length}</strong> to import
          {counts.length > 0 && <> ({counts.map(([s, n]) => `${n} ${STATUS_LABELS[s].toLowerCase()}`).join(', ')})</>}
          {hours > 0 && <>, {Math.round(hours * 10) / 10} hours</>}
          {plan.skipped.length > 0 && <>, <strong>{plan.skipped.length}</strong> skipped</>}
          {warningCount > 0 && <>, {warningCount} {warningCount === 1 ? 'note' : 'notes'}</>}
        </p>
        {fileErrors.map((e) => <p key={e} className="warning">{e}</p>)}
        <button className="btn-primary" onClick={onSave} disabled={plan.toInsert.length === 0}>
          Import {plan.toInsert.length} {plan.toInsert.length === 1 ? 'game' : 'games'}
        </button>
      </div>

      <SkippedList skipped={plan.skipped} />

      <ol className="import-rows">
        {rows.map((r) => {
          const g = r.game
          const skipped = !inserting.has(r)
          return (
            <li key={r.rowNumber} className={`import-row ${skipped ? 'is-skipped' : ''}`}>
              <div className="import-row-head">
                <span className="muted small">Row {r.rowNumber}</span>
                <strong>{g.title}</strong>
                {!r.error && <span className={`badge badge-${g.status}`}>{STATUS_LABELS[g.status]}</span>}
                {skipped && <span className="badge">Skipped</span>}
              </div>
              <dl className="import-facts">
                <div><dt>Started</dt><dd>{formatGameDate(g.started_on, g.started_precision) || '–'}</dd></div>
                <div><dt>Finished</dt><dd>{formatGameDate(g.finished_on, g.finished_precision) || '–'}</dd></div>
                <div><dt>Hours</dt><dd>{formatHours(g.hours) || '–'}</dd></div>
                <div><dt>Rating</dt><dd>{g.fun_rating ?? '–'}</dd></div>
              </dl>
              {g.comment && (
                <details className="import-comment">
                  <summary>{g.comment.length > 80 ? `${g.comment.slice(0, 80)}…` : g.comment}</summary>
                  <p>{g.comment}</p>
                </details>
              )}
              {r.error && <p className="error small">{r.error}</p>}
              {r.warnings.map((w) => <p key={w} className="warning small">{w}</p>)}
            </li>
          )
        })}
      </ol>
    </>
  )
}

function SkippedList({ skipped }: { skipped: ImportPlan['skipped'] }) {
  if (skipped.length === 0) return null
  return (
    <div className="skipped">
      <h3>Skipped</h3>
      <ul>
        {skipped.map((s) => (
          <li key={s.row.rowNumber}>
            <strong>{s.row.game.title}</strong> <span className="muted">(row {s.row.rowNumber}): {s.reason}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
