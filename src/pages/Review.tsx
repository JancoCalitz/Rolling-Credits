import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useGames } from '../data/GamesProvider'
import { buildReview, type YearReview } from '../lib/review'
import { CountUp, prefersReducedMotion } from '../lib/motion'
import { formatHours } from '../lib/hours'
import { Ambient, Cover } from '../components/Cover'
import { RawgCredit } from '../components/bits'
import { ShareButton } from '../components/ShareButton'
import { yearCard } from '../lib/shareCard'
import type { Game } from '../types'

interface Slide {
  key: string
  backdrop: Game | null
  body: ReactNode
}

const SLIDE_MS = 6000

function excerpt(text: string, max = 160): string {
  return text.length <= max ? text : `${text.slice(0, text.lastIndexOf(' ', max))}…`
}

function slides(r: YearReview): Slide[] {
  const list: Slide[] = []
  const first = r.games[0] ?? null

  list.push({
    key: 'intro',
    backdrop: r.top ?? first,
    body: (
      <>
        <div className="rv-collage" aria-hidden="true">
          {r.games.slice(0, 9).map((g, i) => (
            <div key={g.id} className="rv-collage-item" style={{ ['--i' as string]: i }}>
              <Cover game={g} effects={false} />
            </div>
          ))}
        </div>
        <p className="rv-kicker">Your year in games</p>
        <h1 className="rv-huge">{r.year}</h1>
        <p className="rv-sub">in review</p>
      </>
    ),
  })

  list.push({
    key: 'count',
    backdrop: first,
    body: (
      <>
        <p className="rv-kicker">This year you finished</p>
        <p className="rv-huge"><CountUp value={r.games.length} ms={900} /></p>
        <p className="rv-sub">{r.games.length === 1 ? 'game' : 'games'}</p>
        <div className="rv-strip">
          {r.games.slice(0, 12).map((g) => <Cover key={g.id} game={g} effects={false} />)}
        </div>
      </>
    ),
  })

  if (r.hours > 0) {
    const days = Math.round((r.hours / 24) * 10) / 10
    list.push({
      key: 'hours',
      backdrop: r.longest,
      body: (
        <>
          <p className="rv-kicker">You played for</p>
          <p className="rv-huge"><CountUp value={r.hours} ms={1400} /></p>
          <p className="rv-sub">hours</p>
          <p className="rv-note">
            That's {days} {days === 1 ? 'day' : 'days'} of non-stop gaming
            {r.timed < r.games.length && <> (and {r.games.length - r.timed} more {r.games.length - r.timed === 1 ? 'game' : 'games'} you didn't time)</>}.
          </p>
        </>
      ),
    })
  }

  if (r.top) {
    list.push({
      key: 'top',
      backdrop: r.top,
      body: (
        <>
          <p className="rv-kicker">Game of the year</p>
          <div className="rv-feature"><Cover game={r.top} size="large" /></div>
          <h2 className="rv-title">{r.top.title}</h2>
          <p className="rv-score">★ {r.top.fun_rating} / 10</p>
          {r.top.comment && <blockquote className="rv-quote">“{excerpt(r.top.comment)}”</blockquote>}
        </>
      ),
    })
  }

  if (r.longest && r.longest.id !== r.top?.id) {
    list.push({
      key: 'longest',
      backdrop: r.longest,
      body: (
        <>
          <p className="rv-kicker">Biggest adventure</p>
          <div className="rv-feature"><Cover game={r.longest} size="large" /></div>
          <h2 className="rv-title">{r.longest.title}</h2>
          <p className="rv-score">{formatHours(r.longest.hours)}</p>
        </>
      ),
    })
  }

  if (r.averageRating != null) {
    list.push({
      key: 'verdict',
      backdrop: r.ranked[Math.floor(r.ranked.length / 2)] ?? first,
      body: (
        <>
          <p className="rv-kicker">Average fun</p>
          <p className="rv-huge"><CountUp value={r.averageRating} ms={1200} /><span className="rv-outof">/10</span></p>
          <p className="rv-note">
            {r.averageRating >= 8 ? 'A seriously good year.' : r.averageRating >= 6.5 ? 'Solid picks, a few misses.' : 'Tough year. Next one will be better.'}
          </p>
        </>
      ),
    })
  }

  list.push({
    key: 'outro',
    backdrop: r.top ?? first,
    body: (
      <>
        <p className="rv-kicker">That's a wrap</p>
        <ol className="rv-ranked">
          {r.ranked.slice(0, 10).map((g, i) => (
            <li key={g.id} style={{ ['--i' as string]: i }}>
              <span className="rv-rank">{i + 1}</span>
              <Cover game={g} size="thumb" />
              <span className="rv-ranked-title">{g.title}</span>
              {g.fun_rating != null && <span className="rv-ranked-score">★ {g.fun_rating}</span>}
            </li>
          ))}
        </ol>
        <p className="rv-sub">Roll on {r.year + 1}</p>
      </>
    ),
  })

  return list
}

/** Full-screen, tap-through story of one year. */
export default function ReviewPage() {
  const { year } = useParams()
  const navigate = useNavigate()
  const { games, loading } = useGames()
  const review = useMemo(() => buildReview(games, Number(year)), [games, year])
  const list = useMemo(() => slides(review), [review])
  const [index, setIndex] = useState(0)
  const reduced = prefersReducedMotion()
  const close = useCallback(() => navigate('/stats'), [navigate])

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, list.length - 1)), [list.length])
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), [])

  // Auto-advance like a story (not with reduced motion, and not past the last slide).
  useEffect(() => {
    if (reduced || index >= list.length - 1) return
    const t = setTimeout(next, SLIDE_MS)
    return () => clearTimeout(t)
  }, [index, list.length, next, reduced])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, close])

  if (loading && games.length === 0) return <div className="rv"><p className="rv-loading">Loading…</p></div>
  if (review.games.length === 0) {
    return (
      <div className="rv">
        <div className="rv-slide"><p className="rv-sub">No finished games in {year}.</p></div>
        <button className="btn-ghost rv-close" onClick={close}>Close</button>
      </div>
    )
  }

  const slide = list[index]
  return (
    <div className="rv" role="dialog" aria-modal="true" aria-label={`${year} in review`}>
      {slide.backdrop && <Ambient key={slide.key} game={slide.backdrop} className="rv-ambient" />}
      <div className="rv-progress" aria-hidden="true">
        {list.map((s, i) => (
          <span key={s.key} className={i < index ? 'done' : i === index ? (reduced ? 'done' : 'active') : ''}>
            <i style={i === index && !reduced ? { animationDuration: `${SLIDE_MS}ms` } : undefined} />
          </span>
        ))}
      </div>
      <button className="btn-ghost rv-close" onClick={close} aria-label="Close review">✕</button>

      <div className="rv-tap rv-tap-prev" onClick={prev} aria-hidden="true" />
      <div className="rv-tap rv-tap-next" onClick={next} aria-hidden="true" />

      <section key={slide.key} className="rv-slide" aria-live="polite">
        {slide.body}
      </section>

      <div className="rv-nav">
        <button className="btn-ghost" onClick={prev} disabled={index === 0}>Back</button>
        <span className="rv-count">{index + 1} / {list.length}</span>
        {index < list.length - 1 ? (
          <button className="btn-primary" onClick={next}>Next</button>
        ) : (
          <span className="rv-end-actions">
            <ShareButton make={() => yearCard(review)} filename={`${review.year}-in-games.png`} title={`${review.year} in games`} />
            <button className="btn-primary" onClick={close}>Done</button>
          </span>
        )}
      </div>
      <div className="rv-credit"><RawgCredit /></div>
    </div>
  )
}
