#!/usr/bin/env bash
# `novadev renumber todo` and the lock of a todo in work — the cases of round rev 3 of FEAT-0025, each built in a
# fresh throw-away copy, with ONE line per case that says what happened:
#
#   tests/tools/lock-cases.sh <new folder> [<case>…]        no case named: all of them
#
# Every copy (tests/tools/copy-project.sh of this checkout) gets a batch of today on main with two todos,
# `01-first-thing` and `02-second-thing`, committed. The question of each case is the same: can ONE todo end up
# in work under TWO names — `novadev status` in the main checkout then says "in work — 2 todo(s)" for one todo?
#
#   holder          a worktree holds the first todo and renumbers it (main has it too)        → must be refused
#   elsewhere       a worktree holds it, ANOTHER worktree renumbers it                         → must be refused
#   batch-lock      a worktree holds the WHOLE batch, another renumbers a todo and the batch   → must be refused
#   paused          the holder paused it (`novadev work pause`), another worktree renumbers it → must be refused
#   own-todo        the holder's OWN todo (only its worktree has it) clashes with main: `renumber clashes` → the lock must follow
#   then-start      nobody holds the second todo; a worktree renumbers it; THEN it is started under the new name
#                   there and under the old name on main                                       → in work twice? (rev 3: yes)
#   sibling         the same, when a sibling worktree shares the todo and main does not have it → in work twice? (rev 3: yes, and no word in `next`)
#   parked-branch   the holder renumbers its own todo that a branch WITHOUT a checkout carries; then the branch
#                   is checked out and the todo started there                                  → in work twice? (rev 3: yes)
#   paused-travels  a paused lock is committed, merged (`novadev worktree merge`), its worktree removed: the lock
#                   is a FILE on main, the registry is empty; a new worktree renumbers the todo; both names are
#                   resumed                                                                    → in work twice? (rev 3: yes)
#   dead-worktree   the holder's worktree folder is deleted; another worktree renumbers        → refused; what clears the lock?
#
# The whole output of every command is kept in <new folder>/<case>.log. The CLI is this checkout's bin/novadev.ts.
# It writes only under <new folder>.
set -uo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cli="$here/../../bin/novadev.ts"
dest="${1:?usage: lock-cases.sh <new folder> [<case>…]}"
shift
mkdir -p "$dest"
dest="$(cd "$dest" && pwd)"
all="holder elsewhere batch-lock paused own-todo then-start sibling parked-branch paused-travels dead-worktree"
cases="${*:-$all}"
B="$(date +%F)"
nd() { bun "$cli" "$@"; }
# x <words…> : run in the log, with the command and its exit code
x() { echo "\$ $*" >> "$log"; "$@" >> "$log" 2>&1; local c=$?; echo "[exit $c]" >> "$log"; return $c; }
# One answer of `novadev renumber …` as a word: "refused", "renumbered", or "error".
answer() { if grep -q '"error"' "$1"; then grep -q 'is in work\|it is one batch' "$1" && echo refused || echo error; else echo renumbered; fi; }
# How many todos `novadev status` on main lists as in work.
inwork() { ( cd "$root" && nd status 2>/dev/null | sed -n 's/^in work — \([0-9]*\) .*/\1/p' | head -1 ) | grep . || echo 0; }
fresh() { # <case> : the copy, two todos on main; sets root, batch, log
  root="$dest/$1"; log="$dest/$1.log"; : > "$log"
  "$here/copy-project.sh" "$here/../.." "$root" >> "$log" 2>&1
  cd "$root"
  echo '{ "parts": [ { "slug": "first-thing", "title": "The first thing", "request": "x" }, { "slug": "second-thing", "title": "The second thing", "request": "x" } ] }' > "$dest/two.json"
  batch="$(nd file-todo file "$dest/two.json" --new-batch | sed -n 's|.*"ref": "\(.*\)/01-first-thing".*|\1|p')"
  git add -A && git commit -q -m "two todos"
}
wt() { ( cd "$root" && x nd worktree create "$@" ); }
in_() { cd "$root-worktrees/$1"; }
own() { mkdir -p ".novadev/todos/$batch/$1" && printf '# prompt — %s\n\n## A thing\n\nBy hand.\n' "${1#*-}" > ".novadev/todos/$batch/$1/prompt.md"; }

for name in $cases; do
  case "$name" in
    holder)
      fresh holder; wt w; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      nd renumber todo "$batch/01-first-thing" > "$dest/holder.json" 2>&1; cat "$dest/holder.json" >> "$log"
      echo "holder: $(answer "$dest/holder.json"); in work on main: $(inwork)" ;;
    elsewhere)
      fresh elsewhere; wt w; wt a; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      in_ a; nd renumber todo "$batch/01-first-thing" > "$dest/elsewhere.json" 2>&1; cat "$dest/elsewhere.json" >> "$log"
      echo "elsewhere: $(answer "$dest/elsewhere.json"); in work on main: $(inwork)" ;;
    batch-lock)
      fresh batch-lock; wt w; wt a; in_ w; x nd work start "$batch" --agent claude-code/the-holder
      in_ a; nd renumber todo "$batch/02-second-thing" > "$dest/batch-lock.json" 2>&1; cat "$dest/batch-lock.json" >> "$log"
      nd renumber batch "$batch" > "$dest/batch-lock-b.json" 2>&1; cat "$dest/batch-lock-b.json" >> "$log"
      echo "batch-lock: a todo of it: $(answer "$dest/batch-lock.json"); the batch: $(answer "$dest/batch-lock-b.json")" ;;
    paused)
      fresh paused; wt w; wt a; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      echo '{ "phase": 3, "stopped": "half way", "next": "the other half" }' > "$dest/pause.json"; x nd work pause "$batch/01-first-thing" "$dest/pause.json"
      in_ a; nd renumber todo "$batch/01-first-thing" > "$dest/paused.json" 2>&1; cat "$dest/paused.json" >> "$log"
      echo "paused: $(answer "$dest/paused.json")" ;;
    own-todo)
      fresh own-todo; wt w; in_ w; own 05-own-thing; x nd work start "$batch/05-own-thing" --agent claude-code/the-holder
      ( cd "$root" && own 05-other-thing && git add -A && git commit -q -m "main: 05-other-thing, by hand" )
      nd renumber clashes > "$dest/own-todo.json" 2>&1; cat "$dest/own-todo.json" >> "$log"
      to="$(sed -n 's|.*"to": "'"$batch"'/\(.*\)".*|\1|p' "$dest/own-todo.json" | head -1)"
      echo "own-todo: $(answer "$dest/own-todo.json") to ${to:-?}; the lock file names: $(sed -n 's/^todo: //p' ".novadev/todos/$batch/${to:-x}/working.md" 2>/dev/null || echo '(no lock file there)'); the registry: $(ls "$root/.git/novadev/locks" | tr '\n' ' ')" ;;
    then-start)
      fresh then-start; wt a; in_ a
      nd renumber todo "$batch/02-second-thing" > "$dest/then-start.json" 2>&1; cat "$dest/then-start.json" >> "$log"
      x nd work start "$batch/03-second-thing" --agent claude-code/session-in-a
      ( cd "$root" && x nd work start "$batch/02-second-thing" --agent claude-code/session-on-main )
      echo "then-start: $(answer "$dest/then-start.json") while nobody held it; a word about the other place in next: $(grep -c 'keeps its old number' "$dest/then-start.json"); then started under both names — in work on main: $(inwork) (1 todo)" ;;
    sibling)
      fresh sibling; wt s; in_ s; own 04-own-thing; git add -A && git commit -q -m "s: 04-own-thing"
      ( cd "$root" && x git worktree add -q -b s2 "$root-worktrees/s2" s )
      in_ s2; nd renumber todo "$batch/04-own-thing" > "$dest/sibling.json" 2>&1; cat "$dest/sibling.json" >> "$log"
      x nd work start "$batch/05-own-thing" --agent claude-code/session-in-s2
      in_ s; x nd work start "$batch/04-own-thing" --agent claude-code/session-in-s
      echo "sibling: $(answer "$dest/sibling.json") while nobody held it; lines in next: $(bun -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).renumbered?.[0]?.next?.length ?? "?")' "$dest/sibling.json") (1 = the sync line alone); then started under both names — in work on main: $(inwork) (1 todo)" ;;
    parked-branch)
      fresh parked-branch; wt s; in_ s; own 04-own-thing; git add -A && git commit -q -m "s: 04-own-thing"; git branch parked s
      x nd work start "$batch/04-own-thing" --agent claude-code/the-holder
      nd renumber todo "$batch/04-own-thing" > "$dest/parked-branch.json" 2>&1; cat "$dest/parked-branch.json" >> "$log"
      ( cd "$root" && x git worktree add -q "$root-worktrees/parked" parked && cd "$root-worktrees/parked" && x nd work start "$batch/04-own-thing" --agent claude-code/second-session )
      echo "parked-branch: the holder's renumbering: $(answer "$dest/parked-branch.json"); the branch checked out afterwards and the todo started there — in work on main: $(inwork) (1 todo)" ;;
    paused-travels)
      fresh paused-travels; wt w; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      echo '{ "phase": 3, "stopped": "half way", "next": "the other half" }' > "$dest/pause.json"; x nd work pause "$batch/01-first-thing" "$dest/pause.json"
      nd sync >> "$log" 2>&1; git add -A && git commit -q -m "w: paused"
      ( cd "$root" && x nd worktree merge w --yes; x nd worktree remove w )
      reg="$(ls "$root/.git/novadev/locks" 2>/dev/null | wc -l)"
      wt b; in_ b; nd renumber todo "$batch/01-first-thing" > "$dest/paused-travels.json" 2>&1; cat "$dest/paused-travels.json" >> "$log"
      x nd work start "$batch/03-first-thing" --agent claude-code/session-in-b
      ( cd "$root" && x nd work start "$batch/01-first-thing" --agent claude-code/session-on-main )
      echo "paused-travels: registry locks after the merge and the removal: $reg (the lock is a file on main); the renumbering in a new worktree: $(answer "$dest/paused-travels.json"); both names resumed — in work on main: $(inwork) (1 todo)" ;;
    dead-worktree)
      fresh dead-worktree; wt dead; wt a; in_ dead; x nd work start "$batch/01-first-thing" --agent claude-code/dead-session
      cd "$root"; rm -rf "$root-worktrees/dead"
      in_ a; nd renumber todo "$batch/01-first-thing" > "$dest/dead-worktree.json" 2>&1; cat "$dest/dead-worktree.json" >> "$log"
      says_gone="$(grep -c -i 'gone\|no longer\|deleted\|missing' "$dest/dead-worktree.json")"
      stop="$(nd work stop "$batch/01-first-thing" --take 2>&1 | grep -c 'no lock to release')"; left1="$(ls "$root/.git/novadev/locks" | wc -l)"
      ( cd "$root" && x nd worktree remove dead ); left2="$(ls "$root/.git/novadev/locks" 2>/dev/null | wc -l)"
      nd renumber todo "$batch/01-first-thing" --dry-run > "$dest/dead-worktree-2.json" 2>&1; cat "$dest/dead-worktree-2.json" >> "$log"
      echo "dead-worktree: $(answer "$dest/dead-worktree.json"); the refusal says the worktree is gone: $([ "$says_gone" -gt 0 ] && echo yes || echo no); \`work stop --take\` there says 'no lock to release': $([ "$stop" -gt 0 ] && echo yes || echo no) (locks left: $left1); after \`novadev worktree remove dead\`: locks left $left2, the renumbering: $(answer "$dest/dead-worktree-2.json")" ;;
    *) echo "lock-cases.sh: no case \"$name\" — the cases: $all" >&2; exit 2 ;;
  esac
done
