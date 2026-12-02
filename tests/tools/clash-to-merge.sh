#!/usr/bin/env bash
# From a clash to the merge, in one run — what a tester's round does with the fixture of make-clash.sh:
#
#   tests/tools/clash-to-merge.sh <copy> [<actor>] [--merge-main-first] [--no-merge-attempt] [--no-cure]
#
# <copy> is a throw-away copy (tests/tools/copy-project.sh) in which tests/tools/make-clash.sh has run: worktree
# `beta` holds numbers that `main` gave to something else. It prints every command and what it answered:
#   1. (--merge-main-first: "order B") in beta `git merge main`, `novadev sync --after-merge`;
#   2. in beta: the PROBLEM lines of `novadev sync --check` and of `novadev doctor`, any "duplicate id" line,
#      and `novadev worktree gate beta`, whole;
#   3. from the main checkout: `novadev worktree merge beta --yes`, then `queue add`, `queue run`, `queue list`,
#      whole — and whether main's tip moved. NOTE: `novadev worktree merge` merges main INTO beta first, so after
#      this step beta is in the state of "order B" whatever it was before. --no-merge-attempt leaves the step
#      out: the cure then runs on beta as it was ("order A", pure);
#   4. the cure in beta: `renumber-check.ts baseline`, `novadev renumber clashes --dry-run`, the real run with
#      `--by <actor>`, `renumber-check.ts compare`, what each renumbering answered (counts, `next`, `left`),
#      `git diff --stat -- .novadev/archive` (old evidence must not change on a task branch), `novadev sync`,
#      `renumber-check.ts check` with the baseline, a commit. --no-cure stops before this step;
#   5. after the cure: `novadev worktree gate beta`, `novadev worktree merge beta --yes`, and what main holds.
# The answers are kept beside the copy, in <copy>-clash-run/ (dry.json, real.json, the baseline).
# It writes only in the copy and its worktrees. The CLI is this checkout's bin/novadev.ts.
set -uo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cli="$here/../../bin/novadev.ts"
copy="$(cd "${1:?usage: clash-to-merge.sh <copy> [<actor>] [--merge-main-first] [--no-merge-attempt] [--no-cure]}" && pwd)"
shift
actor="claude-code/claude-fable-5-2-tester"
order_b=0
attempt=1
cure=1
for arg in "$@"; do
  case "$arg" in
    --merge-main-first) order_b=1 ;;
    --no-merge-attempt) attempt=0 ;;
    --no-cure) cure=0 ;;
    --*) echo "clash-to-merge.sh: unknown option $arg" >&2; exit 2 ;;
    *) actor="$arg" ;;
  esac
done
beta="$copy-worktrees/beta"
[ -d "$beta/.novadev" ] || { echo "clash-to-merge.sh: no worktree $beta — run tests/tools/make-clash.sh on the copy first" >&2; exit 1; }
out="$copy-clash-run"
mkdir -p "$out"
nd() { bun "$cli" "$@"; }
run() { echo "\$ $*"; "$@" 2>&1; echo "[exit $?]"; }
say() { echo; echo "===== $*"; }
# The lines of a check that name what is wrong, a number held twice, and the count.
wrong() { grep -n "✗\|duplicate id\|share the number\|problem(s)" | cut -c1-700; }

if [ "$order_b" = 1 ]; then
  say "order B: in beta git merge main, then novadev sync --after-merge"
  ( cd "$beta" && run git merge -q --no-edit main && run nd sync --after-merge | tail -3 && git log --oneline | head -2 )
fi
say "in beta: novadev sync --check — the lines that name what is wrong, and the count"
( cd "$beta" && nd sync --check > "$out/check.txt" 2>&1; echo "[sync --check exit $?]"; wrong < "$out/check.txt" )
say "in beta: novadev doctor — the same lines"
( cd "$beta" && nd doctor > "$out/doctor.txt" 2>&1; echo "[doctor exit $?]"; wrong < "$out/doctor.txt" )
say "in beta: novadev worktree gate beta — whole"
( cd "$beta" && run nd worktree gate beta | cut -c1-700 )
cd "$copy"
if [ "$attempt" = 1 ]; then
  tip="$(git rev-parse --short HEAD)"
  say "from the main checkout: novadev worktree merge beta --yes — whole (it merges main INTO beta first)"
  run nd worktree merge beta --yes | cut -c1-700
  say "the merge queue: queue add beta, queue run, queue list — whole"
  run nd worktree queue add beta | cut -c1-700
  run nd worktree queue run | cut -c1-900
  run nd worktree queue list | cut -c1-900
  nd worktree queue remove beta >/dev/null 2>&1
  echo "main's tip before: $tip; now: $(git rev-parse --short HEAD)$([ "$tip" = "$(git rev-parse --short HEAD)" ] && echo " — nothing landed" || echo " — SOMETHING LANDED: $(git log --oneline | head -1)")"
  echo "what main holds of the fixture: $(ls .novadev/knowledge/features | grep -c -- '-\(alpha\|beta\)-thing$') feature(s) alpha/beta; todos: $(ls -d .novadev/todos/*/[0-9]*-alpha-work .novadev/todos/*/[0-9]*-beta-work .novadev/archive/*/todos/*/[0-9]*-alpha-work .novadev/archive/*/todos/*/[0-9]*-beta-work 2>/dev/null | sed 's|^\.novadev/||' | tr '\n' ' ')"
fi
[ "$cure" = 1 ] || exit 0

say "the cure in beta: baseline; novadev renumber clashes --dry-run; the real run --by $actor; compare"
cd "$beta"
bun "$here/renumber-check.ts" baseline . "$out/baseline" | tail -1
nd renumber clashes --dry-run > "$out/dry.json" 2>&1; echo "[renumber clashes --dry-run exit $?]"; echo "git status lines after the dry run: $(git status --short | wc -l)"
nd renumber clashes --by "$actor" > "$out/real.json" 2>&1; echo "[renumber clashes --by exit $?]"
run bun "$here/renumber-check.ts" compare "$out/dry.json" "$out/real.json"
bun -e '
const a = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
for (const r of a.renumbered ?? []) {
  console.log(`\n${r.kind} ${r.from} → ${r.to}: moved ${r.moved.length}, rewritten ${r.rewritten.length}, unsure ${r.unsure.length}, read ${(r.read ?? []).length}, recorded ${JSON.stringify(r.recorded ?? [])}`);
  console.log("  rewritten: " + r.rewritten.map((f) => `${f.path} (${f.mentions})`).join("\n             "));
  const by = {};
  for (const u of r.unsure) { const k = u.path.split("/").slice(0, 3).join("/"); by[k] = (by[k] ?? 0) + 1; }
  console.log("  unsure, by folder: " + JSON.stringify(by));
  const name = r.from.split("/").pop();
  console.log(`  unsure lines that hold the WHOLE old name (${name}): ${r.unsure.filter((u) => u.text.includes(name)).length}`);
  console.log("  read: " + JSON.stringify(r.read ?? null));
  console.log("  next:\n    - " + r.next.join("\n    - "));
}
console.log("\nleft: " + JSON.stringify(a.left ?? null, null, 2) + "\nnothing: " + JSON.stringify(a.nothing ?? null) + "   error: " + JSON.stringify(a.error ?? null));' "$out/real.json"
say "what changed in the archive (old evidence: nothing may change on a task branch), and git status"
run git diff --stat -- .novadev/archive
run git status --short
say "novadev sync, then tests/tools/renumber-check.ts check with the baseline"
nd sync > "$out/sync.txt" 2>&1; echo "[sync exit $?]"; grep -n "✗\|PROBLEMS\|since the last commit\|derived" "$out/sync.txt" | cut -c1-300
run bun "$here/renumber-check.ts" check . "$out/real.json" "$out/baseline"
git add -A && git commit -q -m "beta: renumbered (novadev renumber clashes)" && git log --oneline | head -1
say "after the cure: the check, the gate, the merge from main, and what main holds"
nd sync --check 2>&1 | wrong; echo "(no line above: the check names nothing)"
run nd worktree gate beta | cut -c1-400
cd "$copy"
run nd worktree merge beta --yes | cut -c1-400
ls .novadev/knowledge/features | grep -- '-\(alpha\|beta\)-thing$'
ls -d .novadev/todos/*/[0-9]*-alpha-work .novadev/todos/*/[0-9]*-beta-work .novadev/archive/*/todos/*/[0-9]*-alpha-work .novadev/archive/*/todos/*/[0-9]*-beta-work 2>/dev/null | sed 's|^\.novadev/||'
nd sync --check 2>&1 | wrong; echo "(no line above: the check on main names nothing)"
