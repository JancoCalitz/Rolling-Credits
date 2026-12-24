import { useState, type FormEvent } from 'react'
import type { Game, GameStatus, NewGame } from '../types'
import { parseHours } from '../lib/hours'
import { STATUS_LABELS, todayIso } from '../lib/shelf'
import { DateField, type DateValue } from './DateField'
import { RatingInput } from './RatingInput'
import { Cover } from './Cover'
import { CoverPicker } from './CoverPicker'
import { RawgCredit } from './bits'

interface Props {
  game?: Game
  /** Open with status Finished and today's date filled in. */
  finishing?: boolean
  onSave: (changes: NewGame) => Promise<void>
  onCancel: () => void
}

const STATUSES: GameStatus[] = ['playing', 'finished', 'dropped', 'wishlist']

function hoursText(h: number | null): string {
  return h == null ? '' : String(h)
}

/** Add / edit. Only title and status are required. */
export function GameForm({ game, finishing, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(game?.title ?? '')
  const [status, setStatus] = useState<GameStatus>(finishing ? 'finished' : game?.status ?? 'playing')
  const [started, setStarted] = useState<DateValue>({
    date: game?.started_on ?? null,
    precision: game?.started_precision ?? null,
  })
  const [finished, setFinished] = useState<DateValue>(
    finishing && !game?.finished_on
      ? { date: todayIso(), precision: 'day' }
      : { date: game?.finished_on ?? null, precision: game?.finished_precision ?? null },
  )
  const [hours, setHours] = useState(hoursText(game?.hours ?? null))
  const [rating, setRating] = useState<number | null>(game?.fun_rating ?? null)
  const [playedWith, setPlayedWith] = useState(game?.played_with ?? '')
  const [comment, setComment] = useState(game?.comment ?? '')
  const [coverUrl, setCoverUrl] = useState<string | null>(game?.cover_url ?? null)
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const parsedHours = parseHours(hours)
  const hoursInvalid = Number.isNaN(parsedHours) || (parsedHours != null && parsedHours >= 10000)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setError('Give the game a title.')
    if (hoursInvalid) return setError('Hours should look like 68.5 or 68:34.')
    setBusy(true)
    setError(null)
    try {
      await onSave({
        title: title.trim(),
        status,
        started_on: started.date,
        started_precision: started.precision,
        finished_on: finished.date,
        finished_precision: finished.precision,
        hours: parsedHours,
        fun_rating: rating,
        comment: comment.trim() ? comment : null,
        played_with: playedWith.trim() || null,
        cover_url: coverUrl,
        import_raw: game?.import_raw ?? null,
      })
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <form className="game-form" onSubmit={submit}>
      <div className="form-cover">
        <Cover game={{ title: title || 'New game', cover_url: coverUrl }} size="grid" />
        <div className="stack">
          <button type="button" className="btn-ghost" onClick={() => setPicking(true)} disabled={!title.trim()}>
            {coverUrl ? 'Change cover' : 'Find cover'}
          </button>
          {coverUrl && <button type="button" className="btn-ghost" onClick={() => setCoverUrl('')}>Remove cover</button>}
          {coverUrl && <RawgCredit />}
          {!game && !coverUrl && <p className="muted small">A cover is found automatically when you save.</p>}
        </div>
      </div>

      <label>
        Title *
        <input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus={!game} />
      </label>

      <fieldset className="status-picker">
        <legend>Status *</legend>
        {STATUSES.map((s) => (
          <label key={s} className={`chip ${status === s ? 'chip-on' : ''}`}>
            <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} />
            {STATUS_LABELS[s]}
          </label>
        ))}
      </fieldset>

      <DateField label="Started" value={started} onChange={setStarted} />
      <DateField label="Finished" value={finished} onChange={setFinished} />

      <label>
        Hours played
        <input
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          inputMode="decimal"
          placeholder="68.5 or 68:34"
          aria-invalid={hoursInvalid}
        />
        {hoursInvalid && <span className="error small">Use 68.5 or 68:34</span>}
      </label>

      <div className="field">
        <span className="field-label">Fun rating</span>
        <RatingInput value={rating} onChange={setRating} />
      </div>

      <label>
        Played with
        <input value={playedWith} onChange={(e) => setPlayedWith(e.target.value)} placeholder="Optional" />
      </label>

      <label>
        Comment
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={5} />
      </label>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="form-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>

      {picking && (
        <CoverPicker title={title.trim()} onPick={setCoverUrl} onClose={() => setPicking(false)} />
      )}
    </form>
  )
}
