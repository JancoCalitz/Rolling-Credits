import { useState } from 'react'
import type { Game } from '../types'

/** Stable hue from the title, so each title card keeps its colour. */
function hue(title: string): number {
  let h = 0
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

interface Props {
  game: Pick<Game, 'title' | 'cover_url'>
  size?: 'grid' | 'large' | 'thumb'
}

/** Cover art, or a tidy title card when there is none (or it fails to load). */
export function Cover({ game, size = 'grid' }: Props) {
  const [failed, setFailed] = useState(false)
  const className = `cover cover-${size}`
  if (game.cover_url && !failed) {
    return (
      <img
        className={className}
        src={game.cover_url}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    )
  }
  const h = hue(game.title)
  return (
    <div
      className={`${className} title-card`}
      style={{ background: `linear-gradient(160deg, hsl(${h} 35% 26%), hsl(${(h + 40) % 360} 30% 14%))` }}
      aria-hidden="true"
    >
      {size !== 'thumb' && <span>{game.title}</span>}
    </div>
  )
}
