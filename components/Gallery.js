'use client'
import { CoverFlow } from '@/components/Nano'
import { ShuffleIcon, Chevron } from '@/components/ui'

// Studio reuses Cover Flow's drag, wheel, touch and keyboard interactions.
export default function Gallery({ albums, index, setIndex, onSelect, onShuffle }) {
  const current = albums[index]
  if (!current) return <div className="scroll empty"><strong>No Albums</strong><small>Add a record from the Import tab to browse its sleeve.</small></div>

  function shuffle() {
    const pick = onShuffle()
    if (pick) setIndex(albums.indexOf(pick))
  }

  return (
    <div className="scroll gallery">
      <div className="gallery-stage">
        <p aria-live="polite">{index + 1} / {albums.length}</p>
        <CoverFlow albums={albums} index={index} setIndex={setIndex} onSelect={onSelect} size={256} label="Browse sleeves with the arrow keys and open with Enter" />
        <div className="gallery-controls">
          <button className="pill-btn" aria-label="Previous album" disabled={!index} onClick={() => setIndex(index - 1)}><Chevron /></button>
          <button className="pill-btn" onClick={() => onSelect(current)}>View album</button>
          <button className="pill-btn" aria-label="Next album" disabled={index === albums.length - 1} onClick={() => setIndex(index + 1)}><Chevron /></button>
        </div>
        <button className="shuffle-row" onClick={shuffle} disabled={albums.length < 2}><ShuffleIcon /> Shuffle</button>
      </div>
    </div>
  )
}
