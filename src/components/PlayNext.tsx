import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Game } from '../types'
import { useGames } from '../data/GamesProvider'
import { todayIso } from '../lib/shelf'
import { prefersReducedMotion } from '../lib/motion'
import { buzz, HAPTIC } from '../lib/haptics'
import { Cover } from './Cover'

const ITEM = 240 // px, height of one reel slot (keep in sync with CSS --reel-item)
const SPIN_MS = 3600

function buildReel(pool: Game[]): { reel: Game[]; pick: Game } {
  const pick = pool[Math.floor(Math.random() * pool.length)]
  const reel: Game[] = []
  for (let i = 0; i < 28; i++) reel.push(pool[(i + Math.floor(Math.random() * pool.length)) % pool.length])
  reel.push(pick)
  return { reel, pick }
}

/** Slot-machine spin through the wishlist that lands on one game. */
function Spinner({ pool, onClose }: { pool: Game[]; onClose: () => void }) {
  const { saveGame } = useGames()
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const reduced = prefersReducedMotion()
  const [round, setRound] = useState(() => buildReel(pool))
  const [offset, setOffset] = useState(0)
  const [landed, setLanded] = useState(reduced)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  // Start each spin on the next frame so the transition runs.
  useEffect(() => {
    if (reduced) {
      setOffset((round.reel.length - 1) * ITEM)
      return
    }
    setLanded(false)
    setOffset(0)
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setOffset((round.reel.length - 1) * ITEM)))
    // Ticks that slow down with the reel.
    const ticks: ReturnType<typeof setTimeout>[] = []
    for (let i = 1; i <= 14; i++) ticks.push(setTimeout(() => buzz(HAPTIC.tick), SPIN_MS * (1 - Math.pow(1 - i / 15, 2.2))))
    return () => { cancelAnimationFrame(raf); ticks.forEach(clearTimeout) }
  }, [round, reduced])

  async function startPlaying() {
    setBusy(true)
    try {
      const saved = await saveGame(round.pick.id, { status: 'playing', started_on: todayIso(), started_precision: 'day' })
      dialog.current?.close()
      navigate(`/game/${saved.id}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} className="sheet spinner-sheet" onClose={onClose} aria-label="What should I play next?">
      <div className="sheet-head">
        <h2>Play next</h2>
        <button className="btn-ghost" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <div className="reel-window" aria-hidden={!landed}>
        <div
          className="reel"
          style={{ transform: `translateY(${-offset}px)`, transitionDuration: reduced || offset === 0 ? '0ms' : `${SPIN_MS}ms` }}
          onTransitionEnd={() => { setLanded(true); buzz(HAPTIC.land) }}
        >
          {round.reel.map((g, i) => (
            <div className="reel-item" key={i}><Cover game={g} effects={false} /></div>
          ))}
        </div>
      </div>
      <div className={`spin-result ${landed ? 'is-landed' : ''}`} aria-live="polite">
        {landed ? (
          <>
            <p className="spin-kicker">Tonight's pick</p>
            <p className="spin-title">{round.pick.title}</p>
            <div className="spin-actions">
              <button className="btn-ghost" onClick={() => setRound(buildReel(pool))}>Spin again</button>
              <button className="btn-primary" onClick={startPlaying} disabled={busy}>Start playing</button>
            </div>
          </>
        ) : (
          <p className="spin-kicker">Spinning…</p>
        )}
      </div>
    </dialog>
  )
}

/** "What should I play next?" button, shown when there is a wishlist to pick from. */
export function PlayNext({ games }: { games: Game[] }) {
  const [open, setOpen] = useState(false)
  const pool = games.filter((g) => g.status === 'wishlist')
  if (pool.length === 0) return null
  return (
    <>
      <button className="play-next" onClick={() => setOpen(true)}>
        <span className="play-next-die" aria-hidden="true">🎲</span>
        What should I play next?
      </button>
      {open && <Spinner pool={pool} onClose={() => setOpen(false)} />}
    </>
  )
}
