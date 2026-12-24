// Regenerates lib/demo-albums.json, the sample crate shown by "Browse a Demo
// Crate" and ?demo. It is saved in the app so the demo opens instantly and
// doesn't spend the Discogs rate limit everyone shares.
//   node --env-file=.env.local scripts/build-demo.mjs
import { writeFile } from 'node:fs/promises'
import { GENRES } from '../lib/genres.js'

const RECORDS = [
  'Miles Davis Kind of Blue',
  'Fleetwood Mac Rumours',
  "Marvin Gaye What's Going On",
  'Daft Punk Discovery',
  'Pink Floyd The Dark Side of the Moon',
  'Stevie Wonder Songs in the Key of Life',
  'Radiohead OK Computer',
  'Bill Evans Trio Waltz for Debby',
  'A Tribe Called Quest The Low End Theory',
  'Joni Mitchell Blue',
  'Bob Marley Exodus',
  'John Coltrane A Love Supreme',
]

const DISCOGS_GENRES = { 'Funk / Soul': 'Soul', 'Hip Hop': 'Hip-Hop', 'Folk, World, & Country': 'Folk' }
const toGenre = (genres = []) =>
  genres.map(g => DISCOGS_GENRES[g] ?? g).find(g => GENRES.includes(g)) ?? 'Other'

async function discogs(path) {
  const resp = await fetch(`https://api.discogs.com${path}`, {
    headers: {
      Authorization: `Discogs token=${process.env.DISCOGS_TOKEN}`,
      'User-Agent': 'VinylCabinet/1.0 +https://vinylcabinet.vercel.app',
    },
  })
  if (!resp.ok) throw new Error(`Discogs returned ${resp.status} for ${path}`)
  return resp.json()
}

const albums = await Promise.all(RECORDS.map(async (q, i) => {
  const { results } = await discogs(`/database/search?q=${encodeURIComponent(q)}&type=release&format=Vinyl&per_page=5`)
  const hit = results.find(r => r.cover_image && !r.cover_image.endsWith('.gif'))
  if (!hit) throw new Error(`No release with a cover for ${q}`)
  const release = await discogs(`/releases/${hit.id}`)
  return {
    id: `demo-${i}`,
    demo: true,
    artist: release.artists[0].name.replace(/\s*\(\d+\)$/, '').replace(/\*$/, ''),
    title: release.title,
    year: release.year || null,
    genre: toGenre(release.genres),
    label: release.labels?.[0]?.name ?? '',
    image_url: hit.cover_image,
    discogs_id: hit.id,
    market_value: null,
    condition: null,
    tracklist: release.tracklist.slice(0, 12).map(({ position, title, duration }) => ({ position, title, duration })),
  }
}))

await writeFile(new URL('../lib/demo-albums.json', import.meta.url), JSON.stringify(albums, null, 1) + '\n')
console.log(albums.map(a => `${a.artist}: ${a.title} (${a.year}, ${a.genre}, ${a.tracklist.length} tracks)`).join('\n'))
