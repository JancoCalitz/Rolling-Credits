import { useEffect, type CSSProperties } from 'react'
import { useGames } from '../data/GamesProvider'
import { buzz, HAPTIC } from '../lib/haptics'

/** A short celebration when a milestone is reached. Waits until the credits have finished. */
export function MilestoneToast() {
  const { milestone, dismissMilestone, rolling } = useGames()
  const visible = milestone && !rolling

  useEffect(() => {
    if (!visible) return
    buzz(HAPTIC.milestone)
    const t = setTimeout(dismissMilestone, 6000)
    return () => clearTimeout(t)
  }, [visible, dismissMilestone])

  if (!visible) return null
  return (
    <div className="milestone" role="status" onClick={dismissMilestone}>
      <div className="milestone-burst" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--a': `${i * (360 / 14)}deg`, '--d': `${(i % 3) * 60}ms` } as CSSProperties} />)}
      </div>
      <span className="milestone-icon" aria-hidden="true">{milestone.icon}</span>
      <div>
        <p className="milestone-kicker">Milestone</p>
        <p className="milestone-title">{milestone.title}</p>
        <p className="milestone-detail">{milestone.detail}</p>
      </div>
    </div>
  )
}
