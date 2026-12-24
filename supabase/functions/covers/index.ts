// Supabase Edge Function: search RAWG for cover art.
// The RAWG key lives only here, as the RAWG_API_KEY secret.
// The app has no login, so this accepts the anonymous role but answers only
// the GitHub Pages site and localhost.

const ALLOWED_ORIGINS = ['https://jancocalitz.github.io']
const LOCALHOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || LOCALHOST.test(origin))
  return {
    ...(allowed ? { 'Access-Control-Allow-Origin': origin! } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}

interface RawgGame {
  id: number
  name: string
  released: string | null
  background_image: string | null
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin')
  const headers = corsHeaders(origin)
  if (!headers['Access-Control-Allow-Origin']) return json({ error: 'Origin not allowed' }, 403, headers)
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405, headers)

  const key = Deno.env.get('RAWG_API_KEY')
  if (!key) return json({ error: 'RAWG_API_KEY is not set' }, 500, headers)

  let query = ''
  try {
    query = String((await req.json()).query ?? '').trim()
  } catch {
    return json({ error: 'Send JSON: {"query": "..."}' }, 400, headers)
  }
  if (!query || query.length > 100) return json({ error: 'query must be 1–100 characters' }, 400, headers)

  const url = new URL('https://api.rawg.io/api/games')
  url.searchParams.set('key', key)
  url.searchParams.set('search', query)
  url.searchParams.set('page_size', '12')

  const res = await fetch(url)
  if (!res.ok) return json({ error: `RAWG answered ${res.status}` }, 502, headers)
  const data = (await res.json()) as { results?: RawgGame[] }

  const results = (data.results ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    released: g.released,
    image: g.background_image,
  }))
  return json({ results }, 200, headers)
})
