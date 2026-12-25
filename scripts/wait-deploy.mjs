// Waits for Vercel to finish deploying a commit, then exits: 0 when it is live,
// 1 when the deploy failed, 2 when it gave up waiting.
//   npm run wait-deploy              the current commit
//   npm run wait-deploy -- <sha>     another commit (push it first)
//   WAIT_SECONDS=900 npm run wait-deploy
// Needs the GitHub CLI, signed in. Checks every 2 seconds.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)
const EVERY = 2000
const limit = Number(process.env.WAIT_SECONDS ?? 600) * 1000
if (!(limit > 0)) throw new Error('WAIT_SECONDS must be a number above 0')

const sha = (await run('git', ['rev-parse', '--verify', `${process.argv[2] ?? 'HEAD'}^{commit}`])).stdout.trim()
const started = Date.now()
const seconds = () => `${Math.round((Date.now() - started) / 1000)}s`
let failures = 0
let pushed = false

while (Date.now() - started < limit) {
  try {
    // GitHub calls a commit it has never seen "pending", so make sure it has this one.
    if (!pushed) {
      await run('gh', ['api', `repos/{owner}/{repo}/commits/${sha}`, '--silent'], { timeout: 15_000 })
      pushed = true
    }
    const { stdout } = await run('gh', ['api', `repos/{owner}/{repo}/commits/${sha}/status`], { timeout: 15_000 })
    failures = 0
    const vercel = JSON.parse(stdout).statuses.find(s => s.context.startsWith('Vercel'))
    if (vercel && vercel.state !== 'pending') {
      console.log(`${sha.slice(0, 7)} deploy: ${vercel.state} (waited ${seconds()}) ${vercel.target_url ?? ''}`)
      process.exit(vercel.state === 'success' ? 0 : 1)
    }
  } catch (err) {
    if (err.stderr?.includes('HTTP 422')) {
      console.error(`${sha.slice(0, 7)} is not on GitHub. Push it first.`)
      process.exit(1)
    }
    // One dropped request is fine; five in a row is not.
    if (++failures === 5) {
      console.error(err.stderr?.trim() || err.message)
      process.exit(1)
    }
  }
  await new Promise(r => setTimeout(r, EVERY))
}
console.error(`${sha.slice(0, 7)} deploy: no result after ${seconds()}`)
process.exit(2)
