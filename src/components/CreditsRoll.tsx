import { useEffect, useRef, useState, type AnimationEvent } from 'react'
import type { Game } from '../types'
import { formatHours } from '../lib/hours'
import { formatGameDate } from '../lib/dates'
import { prefersReducedMotion } from '../lib/motion'
import { PLAYER_NAME } from '../config'
import { buzz, HAPTIC } from '../lib/haptics'
import { Ambient, Cover } from './Cover'

/**
 * End credits when a game is finished: the credits scroll over the blurred cover,
 * then the cover gets a COMPLETED stamp. Skip with the button, Escape, a tap or any key.
 * With reduced motion it goes straight to a still card with a Close button.
 */
export function CreditsRoll({ game, onDone }: { game: Game; onDone: () => void }) {
  const reduced = prefersReducedMotion()
  const [phase, setPhase] = useState<'roll' | 'stamp'>(reduced ? 'stamp' : 'roll')
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    button.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') return
      e.preventDefault()
      onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  // When the stamp lands: a buzz, then close by itself (only in the animated version).
  useEffect(() => {
    if (phase !== 'stamp' || reduced) return
    const thud = setTimeout(() => buzz(HAPTIC.stamp), 650)
    const t = setTimeout(onDone, 4500)
    return () => { clearTimeout(thud); clearTimeout(t) }
  }, [phase, reduced, onDone])

  function onRollEnd(e: AnimationEvent) {
    if (e.target === e.currentTarget) setPhase('stamp')
  }

  const dates = [
    formatGameDate(game.started_on, game.started_precision),
    formatGameDate(game.finished_on, game.finished_precision),
  ].filter(Boolean)

  return (
    <div className="credits" role="dialog" aria-modal="true" aria-label={`Credits for ${game.title}`} onClick={onDone}>
      <Ambient game={game} className="credits-ambient" />
      <div className="credits-vignette" aria-hidden="true" />

      {phase === 'roll' ? (
        <div className="credits-track" onAnimationEnd={onRollEnd}>
          <p className="credits-kicker">A game by you</p>
          <h2 className="credits-title">{game.title}</h2>
          <div className="credits-block"><span>Played by</span><strong>{PLAYER_NAME}</strong></div>
          {game.played_with && (
            <div className="credits-block"><span>Starring</span><strong>{game.played_with}</strong></div>
          )}
          {dates.length > 0 && (
            <div className="credits-block"><span>Filmed on location</span><strong>{dates.join(' – ')}</strong></div>
          )}
          {game.hours != null && (
            <div className="credits-block"><span>Running time</span><strong>{formatHours(game.hours)}</strong></div>
          )}
          {game.fun_rating != null && (
            <div className="credits-block"><span>Critics say</span><strong className="accent">★ {game.fun_rating} / 10</strong></div>
          )}
          <p className="credits-end">Thanks for playing</p>
        </div>
      ) : (
        <div className="credits-final">
          <div className="stamp-wrap">
            <Cover game={game} size="large" effects={false} />
            <span className="stamp" aria-hidden="true">Completed</span>
          </div>
          <h2 className="credits-final-title">{game.title}</h2>
          <p className="credits-final-meta">
            {[game.hours != null && formatHours(game.hours), game.fun_rating != null && `★ ${game.fun_rating} / 10`]
              .filter(Boolean)
              .join('  ·  ')}
          </p>
        </div>
      )}

      <button ref={button} className="btn-ghost credits-skip" onClick={onDone}>
        {phase === 'roll' ? 'Skip' : 'Close'}
      </button>
    </div>
  )
}
