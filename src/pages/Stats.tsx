import { Link } from 'react-router-dom'
import { useGames } from '../data/GamesProvider'
import { longest, perYear, topRated, totals, type YearStats } from '../lib/stats'
import { reviewYears } from '../lib/review'
import { CountUp } from '../lib/motion'
import { formatHours } from '../lib/hours'
import { Cover } from '../components/Cover'
import { HallOfFame } from '../components/HallOfFame'
import type { Game } from '../types'

function YearBars({ data, field, label, format }: {
  data: YearStats[]
  field: 'games' | 'hours'
  label: string
  format: (n: number) => string
}) {
  const max = Math.max(...data.map((d) => d[field]), 1)
  return (
    <figure className="chart">
      <figcaption>{label}</figcaption>
      <div className="bars" role="img" aria-label={`${label}: ${data.map((d) => `${d.year} ${format(d[field])}`).join(', ')}`}>
        {data.map((d) => (
          <div className="bar-col" key={d.year} tabIndex={0} aria-hidden="true">
            <span className="bar-value">{format(d[field])}</span>
            <div className="bar-track">
              <div className="bar" style={{ height: `${(d[field] / max) * 100}%` }} />
            </div>
            <span className="bar-label">{d.year}</span>
            <span className="tip">{d.year}: {d.games} {d.games === 1 ? 'game' : 'games'}, {formatHours(d.hours) || '0 h'}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}

function Ranked({ title, games, value }: { title: string; games: Game[]; value: (g: Game) => string }) {
  return (
    <div className="ranked">
      <h3>{title}</h3>
      {games.length === 0 ? <p className="muted">Nothing yet.</p> : (
        <ol>
          {games.map((g) => (
            <li key={g.id}>
              <Link to={`/game/${g.id}`}>
                <Cover game={g} size="thumb" />
                <span className="ranked-title">{g.title}</span>
                <span className="ranked-value">{value(g)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export default function StatsPage() {
  const { games, loading } = useGames()
  if (loading && games.length === 0) return <section className="page"><p className="muted">Loading…</p></section>

  const t = totals(games)
  const years = perYear(games)

  return (
    <section className="page stats">
      <h2>Stats</h2>
      <div className="tiles">
        <div className="tile"><span className="tile-value"><CountUp value={t.games} /></span><span className="tile-label">games</span></div>
        <div className="tile"><span className="tile-value"><CountUp value={t.finished} /></span><span className="tile-label">finished</span></div>
        <div className="tile"><span className="tile-value"><CountUp value={t.hours} /></span><span className="tile-label">hours logged</span></div>
        <div className="tile"><span className="tile-value">{t.averageRating == null ? '–' : <CountUp value={t.averageRating} />}</span><span className="tile-label">average fun</span></div>
      </div>

      {reviewYears(games).length > 0 && (
        <div className="review-links">
          {reviewYears(games).map((y) => (
            <Link key={y} to={`/review/${y}`} className="review-link">
              <span className="review-play" aria-hidden="true">▶</span>
              <span><strong>{y}</strong> in review</span>
            </Link>
          ))}
        </div>
      )}

      <HallOfFame games={games} />

      {years.length > 0 ? (
        <>
          <div className="charts">
            <YearBars data={years} field="games" label="Games finished per year" format={String} />
            <YearBars data={years} field="hours" label="Hours per year (finished games)" format={(n) => String(Math.round(n))} />
          </div>
          <details className="table-view">
            <summary>Show as table</summary>
            <table>
              <thead><tr><th>Year</th><th className="num">Games finished</th><th className="num">Hours</th></tr></thead>
              <tbody>
                {years.map((y) => (
                  <tr key={y.year}><td>{y.year}</td><td className="num">{y.games}</td><td className="num">{y.hours}</td></tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">Hours only count games with time recorded.</p>
          </details>
        </>
      ) : (
        <p className="muted">Finish a game with a date to see stats per year.</p>
      )}

      <div className="ranked-wrap">
        <Ranked title="Top rated" games={topRated(games)} value={(g) => `★ ${g.fun_rating}`} />
        <Ranked title="Longest" games={longest(games)} value={(g) => formatHours(g.hours)} />
      </div>
    </section>
  )
}
