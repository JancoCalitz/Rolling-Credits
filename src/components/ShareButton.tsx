import { useState, type MouseEvent } from 'react'
import { shareImage } from '../lib/shareCard'

interface Props {
  make: () => Promise<Blob>
  filename: string
  title: string
  className?: string
  label?: string
}

/** Builds the share image on demand, then shares or downloads it. */
export function ShareButton({ make, filename, title, className = 'btn-ghost', label = 'Share' }: Props) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  async function onClick(e: MouseEvent) {
    e.stopPropagation()
    setState('busy')
    try {
      const result = await shareImage(await make(), filename, title)
      setState(result === 'downloaded' ? 'done' : 'idle')
      if (result === 'downloaded') setTimeout(() => setState('idle'), 2500)
    } catch {
      setState('error')
      setTimeout(() => setState('idle'), 3000)
    }
  }
  return (
    <button className={className} onClick={onClick} disabled={state === 'busy'}>
      {state === 'busy' ? 'Making image…' : state === 'done' ? 'Image saved' : state === 'error' ? 'Could not share' : `↗ ${label}`}
    </button>
  )
}
