#!/usr/bin/env bash
# A throw-away COPY of a project, for a tester's round: nothing a scenario does can reach the real one.
#
#   tests/tools/copy-project.sh <source checkout> <new folder> [--worktrees N] [--branches M] [--keep-default]
#
# What it does, in order:
#   - `git clone --no-hardlinks` (the copy shares no file with the source);
#   - removes the remote `origin`: the copy can never push, and git no longer answers the SOURCE's
#     checked-out branch as the default branch (a clone of a worktree on branch `x` has origin/HEAD → x,
#     and novadev would call `x` the default branch);
#   - makes the branch `main` from what is checked out and checks it out (not with --keep-default:
#     then the branch the source was on stays, and novadev takes it when it is `main` or `master`);
#   - gives the copy a test identity and no signing, and runs `novadev deploy` of the CLI under test,
#     which writes the merge driver a fresh clone lacks (`sync --after-merge` asks for it);
#   - --worktrees N: N worktrees `<new folder>-wt/wNN` on branches `wNN` (plain `git worktree add`);
#   - --branches M: M more branches `parkedNN` that no worktree has checked out.
#
# The CLI under test is this checkout's: bin/novadev.ts beside tests/.
set -euo pipefail

cli="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/bin/novadev.ts"
source_dir="${1:?usage: copy-project.sh <source checkout> <new folder> [--worktrees N] [--branches M] [--keep-default]}"
dest="${2:?the new folder is missing}"
shift 2
worktrees=0
branches=0
keep_default=0
while [ $# -gt 0 ]; do
  case "$1" in
    --worktrees) worktrees="$2"; shift 2 ;;
    --branches) branches="$2"; shift 2 ;;
    --keep-default) keep_default=1; shift ;;
    *) echo "copy-project.sh: unknown option $1" >&2; exit 2 ;;
  esac
done
if [ -e "$dest" ]; then echo "copy-project.sh: $dest exists already — name a new folder" >&2; exit 1; fi

git clone --no-hardlinks -q "$source_dir" "$dest"
cd "$dest"
git remote remove origin
git config user.name 'novadev tester'
git config user.email 'tester@example.invalid'
git config commit.gpgsign false
if [ "$keep_default" = 0 ] && [ "$(git branch --show-current)" != main ]; then git checkout -q -b main; fi
bun "$cli" deploy >/dev/null
if [ -n "$(git status --porcelain)" ]; then
  # The source was deployed by another novadev than the one under test: keep the copy's tree clean.
  git add -A && git commit -q -m 'chore: novadev deploy of the CLI under test (copy for a test round)'
  echo "copy-project.sh: deploy changed files in the copy; committed there"
fi
for i in $(seq 1 "$worktrees"); do
  n=$(printf 'w%02d' "$i")
  git worktree add -q -b "$n" "$dest-wt/$n"
done
for i in $(seq 1 "$branches"); do git branch "$(printf 'parked%02d' "$i")"; done
echo "copy: $dest  branch: $(git branch --show-current)  worktrees: $(git worktree list | wc -l)  branches: $(git branch | wc -l)"
