import { supabase } from '../lib/supabase'

export interface CoverResult {
  id: number
  name: string
  released: string | null
  image: string | null
}

/** Search RAWG through the `covers` Edge Function (the RAWG key never reaches the browser). */
export async function searchCovers(query: string): Promise<CoverResult[]> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.functions.invoke('covers', { body: { query } })
  if (error) {
    throw new Error('Cover search is not available yet. The covers function may not be deployed.')
  }
  return (data as { results: CoverResult[] }).results
}
