import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Accept either the plain project URL or the Data API URL (".../rest/v1/").
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)
  ?.trim()
  .replace(/\/rest\/v1\/?$/, '')
  .replace(/\/+$/, '')
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined

/** True when both Supabase values are set at build time. */
export const isConfigured = Boolean(url && key)

/** No login: the app talks to Supabase as the anonymous role. */
export const supabase: SupabaseClient | null = isConfigured
  ? createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null
