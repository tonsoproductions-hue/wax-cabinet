'use client'
// Settings → Scan Model: choose which Claude model identifies covers and typed
// searches. The choice is saved on this device and sent with each scan; the
// list of modes is lib/models.js.
import { useSyncExternalStore } from 'react'
import { SCAN_MODES, DEFAULT_SCAN_MODE, SCAN_MODE_STORAGE_KEY, getScanMode } from '@/lib/models'

const CHANGE_EVENT = 'vinyl-cabinet-scan-mode-change'

function subscribe(onChange) {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

function choose(id) {
  try {
    localStorage.setItem(SCAN_MODE_STORAGE_KEY, id)
  } catch {
    // Storage can be unavailable (private mode); nothing to remember it in.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export default function ModelPicker() {
  const current = useSyncExternalStore(subscribe, getScanMode, () => DEFAULT_SCAN_MODE)
  const modes = Object.values(SCAN_MODES)

  // Arrow keys move between options, as in any radio group.
  function onKeyDown(e) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const i = modes.findIndex(m => m.id === current)
    const next = modes[(i + step + modes.length) % modes.length]
    choose(next.id)
    e.currentTarget.querySelector(`[data-mode="${next.id}"]`)?.focus()
  }

  return (
    <section className="model-picker" aria-labelledby="model-picker-heading">
      <h2 id="model-picker-heading">Scan Model</h2>
      <p className="model-picker-intro">Which Claude model reads your covers. Stronger models are slower and cost us more, so each still counts toward your daily lookups.</p>
      <div role="radiogroup" aria-labelledby="model-picker-heading" onKeyDown={onKeyDown}>
        {modes.map(m => (
          <button
            key={m.id}
            type="button"
            role="radio"
            data-mode={m.id}
            className="model-option"
            aria-checked={current === m.id}
            tabIndex={current === m.id ? 0 : -1}
            onClick={() => choose(m.id)}
          >
            <span className="model-option-name">{m.name}</span>
            <span className="model-option-meta">{m.meta}</span>
            <span className="model-option-blurb">{m.blurb}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
