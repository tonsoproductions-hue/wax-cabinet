'use client'
import { BrowserSleeve, CoverArt, ShuffleIcon } from '@/components/ui'
import { click } from '@/components/Nano'

// Flip between pages of five title strips, then use a number key to
// select a record and Play to open its details.
const PER_PAGE = 5
// Page letters, skipping I and O as real selectors do (they read as 1 and 0).
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'

function pageName(page) {
  let name = ''
  for (let i = page; i >= 0; i = Math.floor(i / LETTERS.length) - 1) {
    name = LETTERS[i % LETTERS.length] + name
  }
  return name
}

export default function Jukebox({ albums, index, setIndex, onSelect, onMenu, onShuffle }) {
  const current = albums[index]
  const pages = Math.max(1, Math.ceil(albums.length / PER_PAGE))
  // The page and the key that's down both follow from the selected record.
  const page = Math.floor(index / PER_PAGE)
  const slot = index % PER_PAGE
  const letter = pageName(page)
  const first = page * PER_PAGE

  const pick = i => {
    if (i !== index && albums[i]) { setIndex(i); click() }
  }
  // Turning the page keeps the same number key down, as far as the page goes.
  const turn = dir => {
    const next = page + dir
    if (next >= 0 && next < pages) pick(Math.min(albums.length - 1, next * PER_PAGE + slot))
  }
  const shuffle = () => {
    const choice = onShuffle()
    if (choice) { setIndex(albums.indexOf(choice)); click() }
  }

  return (
    <div className="juke-stage">
      <BrowserSleeve album={current} onSelect={onSelect} />
      <div className="juke">
        <div className="juke-arch">
          <button
            className="juke-disc"
            aria-label={current ? `Open ${current.title}` : 'No albums'}
            disabled={!current}
            onClick={() => current && onSelect(current)}
          >
            {/* Keyed so each pick drops a fresh record into the window. */}
            <span className="juke-record" key={current?.id ?? 'empty'}>
              <span className="juke-label">{current && <CoverArt album={current} />}</span>
            </span>
          </button>
        </div>

        <div className="juke-marquee" aria-live="polite">
          <b>{current ? `${letter}${slot + 1}` : '--'}</b>
          <span>
            <strong>{current?.title || (albums.length ? 'Untitled' : 'No Albums')}</strong>
            <em>{current ? [current.artist, current.year].filter(Boolean).join(' · ') : 'Add a record from the Import tab'}</em>
          </span>
        </div>

        {/* Keyed so the strips flip over when the page turns. */}
        <div className="juke-page" key={page} role="group" aria-label={`Page ${letter} of the record list`}>
          {Array.from({ length: PER_PAGE }, (_, n) => {
            const album = albums[first + n]
            return (
              <button
                key={n}
                className={`juke-strip${album && n === slot ? ' on' : ''}`}
                aria-pressed={!!album && n === slot}
                disabled={!album}
                onClick={() => first + n === index ? onSelect(album) : pick(first + n)}
              >
                <i>{letter}{n + 1}</i>
                {album && <b className="juke-strip-art" aria-hidden="true"><CoverArt album={album} /></b>}
                {album && (
                  <span>
                    <strong>{album.title || 'Untitled'}</strong>
                    <small>{album.artist}</small>
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="juke-pager">
          <button className="juke-lever" aria-label="Previous page" disabled={page === 0} onClick={() => turn(-1)}>◀</button>
          <span>Page {letter} <small>{page + 1} of {pages}</small></span>
          <button className="juke-lever" aria-label="Next page" disabled={page >= pages - 1} onClick={() => turn(1)}>▶</button>
        </div>

        <div className="juke-keys" role="group" aria-label="Pick a record on this page">
          {Array.from({ length: PER_PAGE }, (_, n) => (
            <button
              key={n}
              className={`juke-key${albums[first + n] && n === slot ? ' on' : ''}`}
              aria-pressed={!!albums[first + n] && n === slot}
              aria-label={`${letter}${n + 1}`}
              disabled={!albums[first + n]}
              onClick={() => pick(first + n)}
            >
              {n + 1}
            </button>
          ))}
        </div>

        <div className="juke-actions">
          <button className="juke-paddle" onClick={onMenu}>Albums</button>
          <button className="juke-play" disabled={!current} onClick={() => current && onSelect(current)}>Play</button>
          <button className="juke-paddle" onClick={shuffle} disabled={albums.length < 2}><ShuffleIcon size={14} />Shuffle</button>
        </div>
      </div>
      <div className="juke-hint">Punch a number to pick a record and flip the page for more. Press Play to open it.</div>
    </div>
  )
}
