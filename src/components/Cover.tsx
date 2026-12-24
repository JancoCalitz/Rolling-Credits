import { useState, type CSSProperties, type PointerEvent } from 'react'
import type { Game } from '../types'
import { canHover, prefersReducedMotion } from '../lib/motion'
import { sizedCover } from '../data/autoCover'

/** Stable hue from the title, so each title card keeps its colour. */
export function hue(title: string): number {
  let h = 0
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

export function titleGradient(title: string): string {
  const h = hue(title)
  return `linear-gradient(160deg, hsl(${h} 35% 26%), hsl(${(h + 40) % 360} 30% 14%))`
}

interface Props {
  game: Pick<Game, 'title' | 'cover_url'> & Partial<Pick<Game, 'id' | 'fun_rating' | 'status'>>
  size?: 'grid' | 'large' | 'thumb'
  /** Give the cover a view-transition name so it can fly between pages. */
  transition?: boolean
  /** 3D tilt and shine under the mouse (PC). */
  tilt?: boolean
  /** Show the animated "now playing" equaliser. */
  showPlaying?: boolean
  /** Extra effects such as the gold shimmer for 10/10. Off for tiny thumbnails. */
  effects?: boolean
}

/** Cover art, or a tidy title card when there is none (or it fails to load). */
export function Cover({ game, size = 'grid', transition, tilt, showPlaying, effects = size !== 'thumb' }: Props) {
  const [failed, setFailed] = useState(false)
  const masterpiece = effects && game.fun_rating === 10
  const playing = showPlaying && game.status === 'playing'

  const style: CSSProperties = {}
  if (transition && game.id) style.viewTransitionName = `cover-${game.id}`

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (!tilt || !canHover() || prefersReducedMotion()) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 16}deg`)
    el.style.setProperty('--mx', `${x * 100}%`)
    el.style.setProperty('--my', `${y * 100}%`)
  }
  function onLeave(e: PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget
    for (const p of ['--rx', '--ry', '--mx', '--my']) el.style.removeProperty(p)
  }

  const classes = ['cover', `cover-${size}`, tilt && 'tilt', masterpiece && 'is-masterpiece'].filter(Boolean).join(' ')

  return (
    <div className={classes} style={style} onPointerMove={tilt ? onMove : undefined} onPointerLeave={tilt ? onLeave : undefined}>
      {game.cover_url && !failed ? (
        <img className="cover-img" src={sizedCover(game.cover_url, size === 'large' ? 640 : 420)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
      ) : (
        <div className="title-card" style={{ background: titleGradient(game.title) }} aria-hidden="true">
          {size !== 'thumb' && <span>{game.title}</span>}
        </div>
      )}
      {playing && (
        <span className="eq" aria-label="Now playing" role="img">
          <i /><i /><i /><i />
        </span>
      )}
    </div>
  )
}

/** Blurred cover (or title colours) used as a glowing backdrop. */
export function Ambient({ game, className = '' }: { game: Pick<Game, 'title' | 'cover_url'>; className?: string }) {
  const style: CSSProperties = game.cover_url
    ? { backgroundImage: `url("${sizedCover(game.cover_url, 420)}")` }
    : { background: titleGradient(game.title) }
  return <div className={`ambient ${className}`} style={style} aria-hidden="true" />
}
