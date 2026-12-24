import { useEffect, useState } from 'react'
import type { ShelfState } from '../components/ShelfControls'

const KEY = 'rolling-credits:shelf'
const DEFAULT: ShelfState = { status: 'all', query: '', sort: 'date', dir: 'desc' }

/** Filter/sort choices survive moving between pages and reloads. */
export function useShelfState(): [ShelfState, (s: ShelfState) => void] {
  const [state, setState] = useState<ShelfState>(() => {
    try {
      return { ...DEFAULT, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }
    } catch {
      return DEFAULT
    }
  })
  useEffect(() => {
    sessionStorage.setItem(KEY, JSON.stringify(state))
  }, [state])
  return [state, setState]
}
