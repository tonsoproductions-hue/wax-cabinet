// Screenshots every look (phone, album detail, browse tab, desktop) and checks
// each one loaded, with no error alert and no sideways overflow.
//   npm run shots                                  build, serve and shoot this checkout
//   npm run shots -- --url http://localhost:3000   use a server that is already running
//   npm run shots -- --url <site> --owner <id>     use a real shared crate, not the sample one
//   options: --themes studio,wood  --out .shots/run  --jobs 4
// Writes PNGs, sheet.png (everything on one page) and report.json; exits 1 if a check fails.
//
// It is quick because looks run side by side, each in its own browser profile,
// and every step waits for the page to be ready instead of for a fixed time.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { availableParallelism, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { THEMES, THEME_STORAGE_KEY } from '../lib/themes.js'

const root = resolve(import.meta.dirname, '..')
const { values: opt } = parseArgs({
  options: {
    url: { type: 'string' },
    owner: { type: 'string' },
    themes: { type: 'string', default: Object.keys(THEMES).join(',') },
    out: { type: 'string', default: join(root, '.shots/run') },
    // Half the cores, so the rest of the machine stays usable.
    jobs: { type: 'string', default: String(Math.min(8, Math.ceil(availableParallelism() / 2))) },
  },
})
const themes = opt.themes.split(',')
const unknown = themes.filter(t => !(t in THEMES))
if (unknown.length) throw new Error(`Unknown look: ${unknown.join(', ')}`)
const jobs = Number(opt.jobs)
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs must be a whole number above 0')
const out = resolve(opt.out)
const TIMEOUT = 20_000
// Real covers can be huge photos: after this long, shoot anyway and say how many are missing.
const COVER_WAIT = 4500
const sleep = ms => new Promise(r => setTimeout(r, ms))

const CHROME = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(p => p && existsSync(p))
if (!CHROME) throw new Error('Chrome not found. Set CHROME_PATH.')

// A sample crate answered in place of Supabase, so runs need no keys or network
// and look the same every time. Includes a long title to catch overflow.
const SAMPLE_OWNER = '00000000-0000-4000-8000-000000000000'
const SAMPLE = [
  ['Al Green', "Let's Stay Together", 1972, 'Soul'], ['Bill Evans Trio', 'Waltz for Debby', 1962, 'Jazz'],
  ['Bob Marley & The Wailers', 'Exodus', 1977, 'Reggae'], ['Daft Punk', 'Discovery', 2001, 'Electronic'],
  ['Fleetwood Mac', 'Rumours', 1977, 'Rock'], ['Joni Mitchell', 'Blue', 1971, 'Folk'],
  ['John Coltrane', 'A Love Supreme', 1965, 'Jazz'], ['Marvin Gaye', "What's Going On", 1971, 'Soul'],
  ['Miles Davis', 'Kind of Blue', 1959, 'Jazz'], ['Pink Floyd', 'The Dark Side of the Moon', 1973, 'Rock'],
  ['Radiohead', 'OK Computer', 1997, 'Rock'], ['Stevie Wonder', 'Songs in the Key of Life', 1976, 'Soul'],
  ['The Beatles', "Sgt. Pepper's Lonely Hearts Club Band (Remastered Anniversary Edition)", 1967, 'Rock'],
  ['A Tribe Called Quest', 'The Low End Theory', 1991, 'Hip-Hop'],
].map(([artist, title, year, genre], i) => ({
  id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
  owner_id: SAMPLE_OWNER, created_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
  artist, title, year, genre, label: 'Sample Records', wanted: false, favorite: i % 5 === 0,
  market_value: 20 + i, condition: null, discogs_id: null,
  tracklist: [{ position: 'A1', title: 'First Song', duration: '4:33' }],
  image_url: 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${i * 26} 55% 42%)"/><circle cx="200" cy="200" r="${60 + i * 7}" fill="hsl(${i * 26 + 150} 60% 70%)"/></svg>`),
}))
const owner = opt.owner ?? SAMPLE_OWNER

async function until(check, what, every = 50) {
  const end = Date.now() + TIMEOUT
  while (Date.now() < end) {
    const value = await check()
    if (value) return value
    await sleep(every)
  }
  throw new Error(`Timed out waiting for ${what}`)
}

const freePort = () => new Promise((ok, fail) => {
  const s = createServer().once('error', fail).listen(0, '127.0.0.1', () => {
    const { port } = s.address()
    s.close(() => ok(port))
  })
})

let server, chrome, profile, ws
async function cleanup() {
  server?.kill()
  if (chrome && chrome.exitCode === null) {
    const gone = new Promise(r => chrome.once('exit', r))
    // Asking Chrome to close is much quicker than a kill signal, which is the fallback.
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: ++nextId, method: 'Browser.close' }))
    else chrome.kill()
    await Promise.race([gone, sleep(3000).then(() => chrome.kill('SIGKILL'))])
  }
  if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => {})
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => cleanup().then(() => process.exit(130)))

// Serves this checkout, built fresh so the pictures are never of old code.
async function serve() {
  const next = join(root, 'node_modules/next/dist/bin/next')
  const built = spawnSync(process.execPath, [next, 'build'], { cwd: root, encoding: 'utf8' })
  if (built.status !== 0) throw new Error(`Build failed:\n${built.stdout}${built.stderr}`)
  const port = await freePort()
  server = spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', String(port)], { cwd: root, stdio: 'ignore' })
  const url = `http://127.0.0.1:${port}`
  await until(() => {
    if (server.exitCode !== null) throw new Error('next start exited early')
    return fetch(`${url}/app`).then(r => r.ok, () => false)
  }, 'the server')
  return url
}

// A minimal Chrome DevTools connection shared by every tab.
let nextId = 0
const replies = new Map()
const listeners = new Map() // sessionId → event handler
async function launch() {
  profile = await mkdtemp(join(tmpdir(), 'vinyl-shots-'))
  chrome = spawn(CHROME, [
    '--headless=new', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' })
  const [port, path] = await until(
    () => readFile(join(profile, 'DevToolsActivePort'), 'utf8').then(t => t.includes('/') && t.trim().split('\n'), () => null), 'Chrome')
  ws = new WebSocket(`ws://127.0.0.1:${port}${path}`)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error('Could not connect to Chrome')) })
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (!m.id) return listeners.get(m.sessionId)?.(m)
    const reply = replies.get(m.id)
    if (!reply) return // Browser.close, sent on the way out
    const { ok, fail } = reply
    replies.delete(m.id)
    if (m.error) fail(new Error(m.error.message))
    else ok(m.result)
  }
}
const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
  const id = ++nextId
  replies.set(id, { ok, fail })
  ws.send(JSON.stringify({ id, method, params, sessionId }))
})

// Opens a tab in its own profile, so looks saved in localStorage can't mix.
async function withTab(width, height, run) {
  const { browserContextId } = await send('Target.createBrowserContext')
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const cdp = (method, params) => send(method, params, sessionId)
  const evaluate = async expression => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  try {
    await cdp('Page.enable')
    await cdp('Emulation.setFocusEmulationEnabled', { enabled: true })
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 500 })
    return await run({ cdp, evaluate, sessionId })
  } finally {
    listeners.delete(sessionId)
    await send('Target.disposeBrowserContext', { browserContextId }).catch(() => {})
  }
}

const sampleHeaders = [
  { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' },
  { name: 'Content-Type', value: 'application/json' },
]

// Settled = fonts loaded, visible images drawn, and one-off animations finished.
// Looping ones (a spinning record) never finish, so they are left running.
// Returns whether anything is still moving, and how many visible images are unfinished.
const SETTLED = `(async () => {
  await document.fonts.ready
  const visible = [...document.images].filter(i => {
    const r = i.getBoundingClientRect()
    return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
  })
  const loaded = visible.filter(i => i.complete)
  await Promise.all(loaded.map(i => i.decode().catch(() => {})))
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
  return {
    loading: visible.length - loaded.length,
    broken: loaded.filter(i => !i.naturalWidth).length,
    moving: document.getAnimations().some(a =>
      a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity),
  }
})()`

async function shoot(base, { theme, tag, width, height }) {
  const result = { theme, tag, problems: [], notes: [] }
  await withTab(width, height, async ({ cdp, evaluate, sessionId }) => {
    listeners.set(sessionId, m => {
      if (m.method === 'Runtime.exceptionThrown') result.problems.push(`page error: ${m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails.text}`)
      if (m.method === 'Fetch.requestPaused') {
        const { requestId, request } = m.params
        cdp('Fetch.fulfillRequest', {
          requestId, responseCode: 200, responseHeaders: sampleHeaders,
          body: request.method === 'OPTIONS' ? '' : Buffer.from(JSON.stringify(SAMPLE)).toString('base64'),
        }).catch(() => {}) // the tab closed first
      }
    })
    await cdp('Runtime.enable')
    if (!opt.owner) await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/rest/v1/vinyl_records*' }] })
    await cdp('Page.addScriptToEvaluateOnNewDocument', {
      source: `try { localStorage.setItem(${JSON.stringify(THEME_STORAGE_KEY)}, ${JSON.stringify(theme)}) } catch {}`,
    })
    const save = async name => {
      const asked = Date.now()
      const page = await until(async () => {
        const now = await evaluate(SETTLED)
        return !now.moving && (!now.loading || Date.now() - asked > COVER_WAIT) && now
      }, `${theme} ${name} to settle`)
      if (page.loading) result.notes.push(`${name}: ${page.loading} covers still loading`)
      if (page.broken) result.notes.push(`${name}: ${page.broken} covers failed to load`)
      // Not innerWidth: a phone's grows to fit whatever overflows.
      if (await evaluate('document.documentElement.scrollWidth') > width + 1) result.problems.push(`${name}: sideways overflow`)
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' })
      await writeFile(join(out, `${theme}-${name}.png`), Buffer.from(data, 'base64'))
    }

    const nav = await cdp('Page.navigate', { url: `${base}/app?c=${encodeURIComponent(owner)}` })
    if (nav.errorText) throw new Error(nav.errorText)
    await until(() => evaluate(`!!document.querySelector('.album-row, .alert')`), `${theme} records`)
    await save(tag) // settles first, so a list drawn in stages is complete when counted
    Object.assign(result, await evaluate(`({
      look: document.documentElement.dataset.theme,
      records: document.querySelectorAll('.album-row').length,
      alert: document.querySelector('.alert')?.innerText ?? null,
    })`))
    if (result.look !== theme) result.problems.push(`shows the ${result.look} look`)
    if (result.alert) result.problems.push(`alert: ${result.alert}`)
    if (!opt.owner && result.records !== SAMPLE.length) result.problems.push(`${result.records} of ${SAMPLE.length} records`)
    if (tag !== 'phone' || !result.records) return

    await evaluate(`document.querySelector('.album-row').click()`)
    await until(() => evaluate(`!!document.querySelector('.detail')`), `${theme} album detail`)
    await save('detail')

    result.browse = await evaluate(`(() => { const t = [...document.querySelectorAll('.tab-item')].at(-1); t.click(); return t.innerText.trim() })()`)
    await until(() => evaluate(`!document.querySelector('.detail') && [...document.querySelectorAll('.tab-item')].at(-1).classList.contains('active')`), `${theme} browse tab`)
    await save('browse')
  }).catch(err => result.problems.push(err.message))
  return result
}

// Every picture on one page, so a single image shows the whole run.
async function contactSheet() {
  const names = ['phone', 'detail', 'browse', 'desktop']
  const cells = await Promise.all(themes.flatMap(theme => names.map(async name => {
    const png = await readFile(join(out, `${theme}-${name}.png`), 'base64').catch(() => '')
    return `<figure><img src="data:image/png;base64,${png}"><figcaption>${theme} ${name}</figcaption></figure>`
  })))
  const html = `<style>body{margin:12px;display:grid;grid-template-columns:repeat(4,auto);gap:12px;justify-content:start;font:13px system-ui;background:#ddd}figure{margin:0}img{height:420px;display:block}</style>${cells.join('')}`
  await withTab(1200, 800, async ({ cdp, evaluate }) => {
    const { frameTree } = await cdp('Page.getFrameTree')
    await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html })
    await evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => {}))).then(() => true)')
    const { cssContentSize: size } = await cdp('Page.getLayoutMetrics')
    const { data } = await cdp('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 0.5 },
    })
    await writeFile(join(out, 'sheet.png'), Buffer.from(data, 'base64'))
  })
}

const started = Date.now()
try {
  await mkdir(out, { recursive: true })
  // Old pictures would hide a look that failed this time.
  await Promise.all(themes.flatMap(t => ['phone', 'detail', 'browse', 'desktop'].map(n => rm(join(out, `${t}-${n}.png`), { force: true }))))
  const [base] = await Promise.all([opt.url ? opt.url.replace(/\/+$/, '') : serve(), launch()])
  const ready = Date.now()

  const queue = themes.flatMap(theme => [
    { theme, tag: 'phone', width: 390, height: 844 },
    { theme, tag: 'desktop', width: 1280, height: 860 },
  ])
  const report = []
  await Promise.all(Array.from({ length: jobs }, async () => {
    for (let job; (job = queue.shift());) report.push(await shoot(base, job))
  }))
  report.sort((a, b) => themes.indexOf(a.theme) - themes.indexOf(b.theme) || b.tag.localeCompare(a.tag))
  await contactSheet()
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 1) + '\n')

  for (const r of report) console.log(`${r.problems.length ? 'FAIL' : 'ok  '} ${r.theme} ${r.tag}: ${r.records ?? 0} records${r.browse ? `, ${r.browse}` : ''}${[...r.problems, ...r.notes].map(p => `\n     ${p}`).join('')}`)
  console.log(`${out}/sheet.png  (ready in ${((ready - started) / 1000).toFixed(1)}s, shots in ${((Date.now() - ready) / 1000).toFixed(1)}s)`)
  if (report.some(r => r.problems.length)) process.exitCode = 1
} finally {
  await cleanup()
}
