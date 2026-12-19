// Scan modes: which Claude model reads a cover or a typed search. Shared by
// the app (Settings → Scan Model, components/ModelPicker.js) and the server
// (app/api/claude/route.server.js), so it must not import anything server-only.
//
// `models` is tried in order, cheapest first, escalating only when a model
// fails or isn't confident (see lib/vision.js). `retryModels` is used when the
// owner says the answer was wrong. `null` means "use the server's
// VISION_MODELS / VISION_RETRY_MODELS", which is what Auto does.
//
// The server can turn modes off with SCAN_MODES (comma-separated ids, e.g.
// "auto,fast"); a request for a disabled mode falls back to Auto.
export const SCAN_MODES = {
  auto: {
    id: 'auto',
    name: 'Auto',
    blurb: 'Starts with the fastest model and steps up only when it’s unsure.',
    meta: 'Recommended',
    models: null,
    retryModels: null,
  },
  fast: {
    id: 'fast',
    name: 'Fast',
    blurb: 'Claude Haiku 5.5. Quickest and cheapest; great for well-known covers.',
    meta: 'Haiku 5.5 · ~1s',
    models: ['claude-haiku-5-5'],
    retryModels: ['claude-sonnet-5-5'],
  },
  balanced: {
    id: 'balanced',
    name: 'Balanced',
    blurb: 'Claude Sonnet 5.5. Better at worn sleeves, small print and rarities.',
    meta: 'Sonnet 5.5 · ~3s',
    models: ['claude-sonnet-5-5'],
    retryModels: ['claude-opus-5-5'],
  },
  best: {
    id: 'best',
    name: 'Most Accurate',
    blurb: 'Claude Opus 5.5. For obscure pressings, bootlegs and hand-drawn covers.',
    meta: 'Opus 5.5 · slowest',
    models: ['claude-opus-5-5'],
    retryModels: ['claude-opus-5-5'],
  },
}

export const DEFAULT_SCAN_MODE = 'auto'
export const SCAN_MODE_STORAGE_KEY = 'vinyl-cabinet-scan-mode'

// The id to send with a scan: the saved choice, or Auto.
export function getScanMode() {
  try {
    const id = localStorage.getItem(SCAN_MODE_STORAGE_KEY)
    return Object.hasOwn(SCAN_MODES, id) ? id : DEFAULT_SCAN_MODE
  } catch {
    return DEFAULT_SCAN_MODE
  }
}
