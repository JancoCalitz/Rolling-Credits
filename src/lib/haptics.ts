/** Vibrate where supported (Android). iPhones ignore this; nothing breaks. */
export function buzz(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern)
  } catch {
    // ignore
  }
}

export const HAPTIC = {
  finish: [30, 60, 30],
  stamp: [70],
  milestone: [20, 40, 20, 40, 60],
  tick: [8],
  land: [40, 30, 90],
}
