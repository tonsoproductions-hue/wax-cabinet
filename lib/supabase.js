import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

// Header that lets our API routes act as the signed-in user.
export async function authHeaders() {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Storage path of a cover photo the given user uploaded, or null.
export function ownCoverPath(imageUrl, userId) {
  const marker = `/album-art/${userId}/`
  const at = imageUrl?.indexOf(marker) ?? -1
  return at === -1 ? null : decodeURIComponent(imageUrl.slice(at + '/album-art/'.length))
}

// Saves a cover photo (already resized by lib/images.js) and returns its public
// URL. It goes straight to storage, whose policies only let people write to
// their own folder, instead of through our server and back out again.
export async function uploadCover(blob, userId) {
  const bucket = supabase.storage.from('album-art')
  const path = `${userId}/${Date.now()}-cover.jpg`
  const { error } = await bucket.upload(path, blob, {
    contentType: 'image/jpeg',
    // A photo never changes at its address. A day, not longer, so deleted
    // covers don't linger in caches.
    cacheControl: '86400',
  })
  if (error) throw new Error(`Cover upload failed: ${error.message}`)
  return bucket.getPublicUrl(path).data.publicUrl
}

// API routes live on the web deployment. The iOS app is a static bundle, so it
// calls them by absolute URL (NEXT_PUBLIC_API_BASE); the website uses relative paths.
export function apiUrl(path) {
  return (process.env.NEXT_PUBLIC_API_BASE || '') + path
}
