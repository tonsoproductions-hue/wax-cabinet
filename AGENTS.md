# Working economically

- Keep one task per thread. Once its pull request is open, start unrelated work in a new thread with a short summary: every call resends the whole conversation.
- Commit each working step. If a usage limit stops the run, the next agent can carry on from the last commit.
- Before handing off a long task, check how much of that provider's usage window is left.
- While iterating, check only what changed. Run lint and both builds once when the change is finished; CI runs them again.
- Combine screenshots into one contact sheet and look at that, rather than opening each image.
- Reuse one local server, and stop it when you finish.

## Deploys

After pushing, run `npm run wait-deploy` rather than `sleep` or a hand-written polling loop.
For pull request checks use `gh pr checks --watch --interval 5`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Worktrees

Create worktrees with `scripts/worktree.sh add <branch>`, not `git worktree add` plus `npm install`. It shares `node_modules` between worktrees instead of installing another 590 MB. Remove a worktree with `git worktree remove` once its PR is merged.

## Screenshots

To check the looks after a visual change, run `npm run shots` rather than writing a new
screenshot script. It covers every look in one go and exits 1 if one fails to load.
It rebuilds `.next`, so stop any `next start` running from this folder first.
