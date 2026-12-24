import { useEffect, useState } from 'react'

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** True on devices with a mouse (hover effects such as cover tilt). */
export function canHover(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

/** Animate a number from 0 up to target. Jumps straight to it with reduced motion. */
export function useCountUp(target: number, ms = 1100): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0))
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target)
      return
    }
    let raf = 0
    let start: number | undefined
    const step = (t: number) => {
      start ??= t
      const p = Math.min(1, (t - start) / ms)
      setValue(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return value
}

/** Show a counted value with the same number of decimals as the final value. */
export function CountUp({ value, ms }: { value: number; ms?: number }) {
  const v = useCountUp(value, ms)
  const decimals = Number.isInteger(value) ? 0 : 1
  return <>{v.toFixed(decimals)}</>
}
