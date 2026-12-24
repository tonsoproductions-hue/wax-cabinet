import { createClient } from '@supabase/supabase-js'

// For API routes: a Supabase client acting as the caller, and a promise of
// their user (null when the token isn't valid). Queries made before the user
// is confirmed are safe, because the database checks the same token itself,
// but don't act on them until it is. Returns null when there's no token.
export function callerFrom(request) {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  )
  const user = supabase.auth.getUser(token).then(({ data, error }) => (error ? null : data.user))
  return { supabase, user }
}

// The same with the user already confirmed, or { user: null }.
export async function supabaseForRequest(request) {
  const caller = callerFrom(request)
  const user = await caller?.user
  return user ? { supabase: caller.supabase, user } : { user: null }
}

// Service-role client for the few jobs that must bypass row-level security
// (deleting an account). Server-only: SUPABASE_SERVICE_ROLE_KEY must never
// get a NEXT_PUBLIC_ prefix or reach the browser.
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export const signInRequired = () =>
  Response.json({ error: 'Sign in to do that' }, { status: 401 })
