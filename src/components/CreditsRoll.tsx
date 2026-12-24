import { useEffect, useRef } from 'react'
import type { Game } from '../types'
import { formatHours } from '../lib/hours'
import { formatGameDate } from '../lib/dates'

/**
 * End credits when a game is finished. Skip with the button, Escape, a tap or any key.
 * With reduced motion the credits are shown still, with a Close button.
 */
export function CreditsRoll({ game, onDone }: { game: Game; onDone: () => void }) {
  const skip = useRef<HTMLButtonElement>(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    skip.current?.focus()
    const onKey = () => onDone()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  const dates = [
    formatGameDate(game.started_on, game.started_precision),
    formatGameDate(game.finished_on, game.finished_precision),
  ].filter(Boolean)

  return (
    <div
      className={`credits ${reduced ? 'credits-still' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Credits for ${game.title}`}
      onClick={onDone}
    >
      <div className="credits-track" onAnimationEnd={onDone}>
        <p className="credits-kicker">Game complete</p>
        <h2 className="credits-title">{game.title}</h2>
        {dates.length > 0 && (
          <div className="credits-block"><span>Played</span><strong>{dates.join(' – ')}</strong></div>
        )}
        {game.hours != null && (
          <div className="credits-block"><span>Time played</span><strong>{formatHours(game.hours)}</strong></div>
        )}
        {game.fun_rating != null && (
          <div className="credits-block"><span>Fun rating</span><strong className="accent">★ {game.fun_rating} / 10</strong></div>
        )}
        {game.played_with && (
          <div className="credits-block"><span>Played with</span><strong>{game.played_with}</strong></div>
        )}
        <p className="credits-end">Thanks for playing</p>
      </div>
      <button ref={skip} className="btn-ghost credits-skip" onClick={onDone}>
        {reduced ? 'Close' : 'Skip'}
      </button>
    </div>
  )
}
