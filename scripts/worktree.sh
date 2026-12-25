#!/usr/bin/env bash
# Git worktrees that share one copy of node_modules on disk.
#
#   scripts/worktree.sh add <branch> [base]   new worktree at ../wax-cabinet-<branch>
#   scripts/worktree.sh share                 make existing worktrees share too
#
# A normal install is about 590 MB per worktree. On macOS (APFS) `cp -c` makes a
# copy-on-write clone instead: it takes seconds, uses almost no extra disk, and
# each worktree can still change its own packages safely. A clone is only made
# when package-lock.json is identical; otherwise `add` runs npm ci.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

worktrees() { git worktree list --porcelain | sed -n 's/^worktree //p'; }
same_lock() { cmp -s "$1/package-lock.json" "$2/package-lock.json"; }
clone() { # <from> <to>, both node_modules paths
  if [ "$(uname)" = Darwin ]; then cp -cR "$1" "$2"; else cp -R --reflink=auto "$1" "$2"; fi
}

case "${1:-}" in
  add)
    branch="${2:?usage: scripts/worktree.sh add <branch> [base]}"
    main="$(worktrees | head -1)"
    dir="$(dirname "$main")/$(basename "$main")-${branch//\//-}"
    if git show-ref --verify --quiet "refs/heads/$branch"; then
      git worktree add "$dir" "$branch"
    else
      git worktree add -b "$branch" "$dir" "${3:-origin/main}"
    fi
    while IFS= read -r w; do
      if [ "$w" != "$dir" ] && [ -d "$w/node_modules" ] && same_lock "$w" "$dir"; then
        clone "$w/node_modules" "$dir/node_modules"
        echo "Ready: $dir (node_modules shared with $w)"
        exit 0
      fi
    done < <(worktrees)
    (cd "$dir" && npm ci --prefer-offline --no-audit --no-fund)
    echo "Ready: $dir (fresh install: no worktree has the same package-lock.json)"
    ;;
  share)
    # Replaces node_modules in each worktree with a clone of the first one that
    # has the same lockfile. Stop dev servers in those worktrees first.
    done_with=()
    while IFS= read -r w; do
      [ -d "$w/node_modules" ] || continue
      src=
      for s in ${done_with[@]+"${done_with[@]}"}; do if same_lock "$s" "$w"; then src="$s"; break; fi; done
      if [ -z "$src" ]; then done_with+=("$w"); echo "keep   $w"; continue; fi
      rm -rf "$w/node_modules.shared"
      clone "$src/node_modules" "$w/node_modules.shared"
      rm -rf "$w/node_modules"
      mv "$w/node_modules.shared" "$w/node_modules"
      echo "shared $w (from $src)"
    done < <(worktrees)
    ;;
  *) sed -n '2,5p' "$0"; exit 1 ;;
esac
