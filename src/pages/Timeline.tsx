import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useGames } from '../data/GamesProvider'
import { buildTimeline, monthNumber, monthOf } from '../lib/timeline'
import { todayIso } from '../lib/shelf'
import { useIsMobile } from '../lib/useIsMobile'
import { sizedCover } from '../data/autoCover'
import { Cover } from '../components/Cover'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function TimelinePage() {
  const { games, loading } = useGames()
  const isMobile = useIsMobile()
  const scroller = useRef<HTMLDivElement>(null)
  const today = todayIso()
  const t = buildTimeline(games, today)
  const W = isMobile ? 84 : 120 // px per month
  const LANE = isMobile ? 64 : 76

  // Start scrolled to the most recent months.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [t?.last, W])

  if (loading && games.length === 0) return <section className="page"><p className="muted">Loading…</p></section>
  if (!t) return <section className="page"><h2>Timeline</h2><p className="muted">Add start or finish dates to see games on the timeline.</p></section>

  const months: number[] = []
  for (let m = t.first; m <= t.last; m++) months.push(m)
  const nowX = (monthNumber(today) - t.first + 0.5) * W

  return (
    <section className="page timeline-page">
      <h2>Timeline</h2>
      <p className="muted small">Scroll sideways. Each bar runs from when a game was started to when it was finished.</p>
      <div className="tl-scroll" ref={scroller}>
        <div className="tl-canvas" style={{ width: months.length * W, '--w': `${W}px`, '--lane': `${LANE}px` } as CSSProperties}>
          <div className="tl-months">
            {months.map((m) => {
              const { year, month } = monthOf(m)
              return (
                <div key={m} className={`tl-month ${month === 0 ? 'is-jan' : ''}`}>
                  {(month === 0 || m === t.first) && <span className="tl-year">{year}</span>}
                  <span>{MONTHS[month]}</span>
                </div>
              )
            })}
          </div>
          <div className="tl-lanes" style={{ height: t.lanes * LANE + 8 }}>
            {months.map((m) => monthOf(m).month === 0 && (
              <div key={m} className="tl-yearline" style={{ left: (m - t.first) * W }} aria-hidden="true" />
            ))}
            <div className="tl-now" style={{ left: nowX }} aria-hidden="true"><span>Now</span></div>
            {t.items.map(({ game, start, end, lane }, i) => (
              <Link
                key={game.id}
                to={`/game/${game.id}`}
                className={`tl-bar tl-${game.status} rise`}
                style={{
                  left: (start - t.first) * W + 3,
                  width: (end - start + 1) * W - 6,
                  top: lane * LANE + 4,
                  height: LANE - 8,
                  '--i': i,
                  ...(game.cover_url ? { '--bg': `url("${sizedCover(game.cover_url, 420)}")` } : {}),
                } as CSSProperties}
                title={game.title}
              >
                <span className="tl-label">
                  <Cover game={game} size="thumb" />
                  <span className="tl-title">{game.title}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
