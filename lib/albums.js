// iPod-style ordering: by artist ignoring a leading "The", then year.
export function sortKey(album) {
  return (album.artist || '').replace(/^the\s+/i, '')
}

export function sortAlbums(albums) {
  return [...albums].sort((a, b) =>
    sortKey(a).localeCompare(sortKey(b), undefined, { sensitivity: 'base' }) ||
    (a.year || 0) - (b.year || 0)
  )
}

// Random pick that skips the most recent picks (up to half the pool),
// so shuffling a crate doesn't keep landing on the same few records.
export function pickRandom(pool, recentIds = []) {
  if (pool.length === 0) return null
  const avoid = new Set(recentIds.slice(0, Math.floor(pool.length / 2)))
  const fresh = pool.filter(a => !avoid.has(a.id))
  const from = fresh.length ? fresh : pool
  return from[Math.floor(Math.random() * from.length)]
}

// One owner's records, newest first, paged past PostgREST's 1,000-row cap.
export async function loadCollection(supabase, ownerId) {
  const PAGE = 1000
  const rows = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('vinyl_records')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

// Your own crate as it was last time, kept on this device so the app opens to
// your records straight away while the latest copy loads.
const CRATE_KEY = 'vinyl-cabinet-crate'

export function savedCrate(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(CRATE_KEY))
    return saved?.userId === userId ? saved.records : null
  } catch {
    return null
  }
}

export function saveCrate(userId, records) {
  try {
    localStorage.setItem(CRATE_KEY, JSON.stringify({ userId, records }))
  } catch {
    // Storage is full or unavailable; an older copy would be misleading.
    forgetCrate()
  }
}

export function forgetCrate() {
  try {
    localStorage.removeItem(CRATE_KEY)
  } catch { /* nothing was saved */ }
}
