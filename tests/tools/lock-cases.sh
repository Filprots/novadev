#!/usr/bin/env bash
# `novadev renumber` and a todo that is in work, or that another place also has — the cases of rounds rev 3 and
# rev 4 of FEAT-0025, each built in a fresh throw-away copy, with ONE line per case that says what happened:
#
#   tests/tools/lock-cases.sh <new folder> [<case>…]        no case named: all of them
#
# Every copy (tests/tools/copy-project.sh of this checkout) gets a batch of today on main with two todos,
# `01-first-thing` and `02-second-thing`, committed. The question of each case is the same: can ONE todo end up
# in work under TWO names — `novadev status` in the main checkout then says "in work — 2 todo(s)" for one todo?
# An answer is written as one word and, for a refusal, its reason: "refused (in work elsewhere)", "refused (one
# todo: the default branch has it)", "refused (one todo: another place has it, no number held twice)",
# "refused (in work here, and another checkout has it)", "refused (a lock that is only a file)", "refused (one
# batch)", "left (<reason>)" for `renumber clashes`, "renumbered", or "error" (read the log).
#
# The ten cases of rev 3, with what rev 4 answers:
#   holder          a worktree holds the first todo and renumbers it (main has it too)        → refused
#   elsewhere       a worktree holds it, ANOTHER worktree renumbers it                         → refused
#   batch-lock      a worktree holds the WHOLE batch, another renumbers a todo and the batch   → refused, both
#   paused          the holder paused it (`novadev work pause`), another worktree renumbers it → refused
#   own-todo        the holder's OWN todo (only its worktree has it) clashes with main: `renumber clashes`
#                                                                                              → renumbered, the lock follows
#   then-start      nobody holds the second todo, which main has too; a worktree renumbers it (dry run, by folder,
#                   by number); then it is started on main                    → refused (rev 3: renumbered, in work twice)
#   sibling         the same, when a sibling worktree shares the todo and main does not have it
#                                                                             → refused (rev 3: renumbered)
#   parked-branch   a todo that a branch WITHOUT a checkout also carries, renumbered by nobody's holder and by
#                   its holder                                                → refused (rev 3: renumbered)
#   paused-travels  a paused lock is committed, merged (`novadev worktree merge`), its worktree removed: the lock
#                   is a FILE on main, the registry is empty; `renumber todo` on main and in a new worktree
#                                                                             → refused (rev 3: renumbered, resumed twice)
#   dead-worktree   the holder's worktree folder is deleted; another worktree renumbers → refused; what clears the lock?
# Round rev 4 added:
#   exception       a branch makes a todo, a second worktree is made from that branch, main gives the number to
#                   another todo: `renumber clashes` in the first → renumbered, `next` names the second; the second
#                   merges the first: one name; both are merged to main
#   exception-window  the same; after the renumbering work is started on the old name in the second worktree and on
#                   the new name in the first; then the second merges the first       → in work twice until then?
#   exception-held  the same, but the second worktree has the todo in work BEFORE: who can cure the clash?
#   exception-batch a branch makes a batch, a second worktree carries it, main makes another batch of that name:
#                   `renumber clashes` in the first → renamed, `next` names the second
#   exception-batch-held  the same, but the second worktree has a todo of the batch in work first: is the batch
#                   renamed all the same, and can the todo then be started under the new name?  → must not be
#   main-shared     on main two todos were merged with one number, three worktrees carry both; main renumbers
#                   one (`novadev renumber todo`): what do the worktrees say BEFORE they sync, and after? A second
#                   worktree does what its line says, then `novadev worktree merge`
#                   Round rev 5: also what that worktree answers before it syncs (`doctor`, `renumber todo` on
#                   the todo main renumbered); with OWN=1 in the environment it first gets, by hand, a todo of
#                   its own with the number main gave the twin (a real clash beside the stale carry)
#   take-start      the file lock of paused-travels, then `novadev work start … --take` on main (the first way out
#                   the refusal names), then `renumber todo` there
#   take-stop       the same with `novadev work stop … --take` (the second way out), then `renumber todo` on main
#                   and in a worktree
#   clone           a `git clone` of a copy in which three locks are committed (a todo in work, a todo paused, a
#                   batch held whole): `novadev status` and `renumber` in the clone            → refused, all
# Round rev 5 added:
#   clone           (extended) then, in the clone, `work stop <batch held whole> --take` and `renumber batch` again
#                                                                             → renamed, no working.md left
#   batch-twin-held main holds a batch whose name its archive has too (by hand: the doctor's state); a worktree
#                   made for its OPEN todo has it in work: `renumber batch` on main, dry run and real; then
#                   `work stop` there and the renaming again                    → refused, then renamed
#   batch-own-lock  main holds the WHOLE batch itself (`work start <batch>`) and renames it (the archive has the
#                   name too): does the lock follow (working.md, the registry, `work stop` on the new name)?
#   batch-added-elsewhere  the same twin on main; a worktree ADDED a todo of its own to that batch and has it
#                   in work (main does not have that todo): `renumber batch` on main  → refused? (rev 5: renamed)
#   take-start-alone, take-stop-alone  the file lock of paused-travels with NO other checkout of the todo: the
#                   refusal on main (both ways offered?), then the resume (`work start … --take`) or the end (`work
#                   stop … --take`) and `renumber todo`                         → renumbered; a resumed lock follows
#   main-shared-feature  main-shared for a FEATURE: two features with one id are on main (FEAT-0090, by hand, as a
#                   landed clash leaves them); worktrees stale and obeys are made; main renumbers one (the command
#                   its `doctor` names). In stale, before it syncs: `sync --check`, the gate, `doctor`, `renumber
#                   clashes` and `renumber feature` dry runs; obeys does what its line says, then `novadev worktree
#                   merge obeys`; stale merges main instead        → no PROBLEM, a refusal? (rev 5: a PROBLEM, and
#                   the command gives a third id)
#   parked-exception  branch s makes a todo (04-own-thing) and a batch; a branch nobody has checked out (`git branch
#                   parked s`) carries both; main gives the number and the name to something else: `renumber
#                   clashes` in s                              → renumbered, both; `next` names the branch parked
#   exception-way-on  two worktrees of one branch line (s, and s2 made from it, which adds a spark of its own); main
#                   gives the number to something else; the refusal in s, then its way on followed literally:
#                   `git merge s2`, `novadev worktree remove s2` (or `git worktree remove`), `renumber clashes`,
#                   `novadev worktree merge s`                  → one name lands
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
all="holder elsewhere batch-lock paused own-todo then-start sibling parked-branch paused-travels dead-worktree exception exception-window exception-held exception-batch exception-batch-held main-shared take-start take-stop clone batch-twin-held batch-own-lock batch-added-elsewhere parked-exception exception-way-on take-start-alone take-stop-alone main-shared-feature"
cases="${*:-$all}"
B="$(date +%F)"
nd() { bun "$cli" "$@"; }
# x <words…> : run in the log, with the command and its exit code
x() { echo "\$ $*" >> "$log"; "$@" >> "$log" 2>&1; local c=$?; echo "[exit $c]" >> "$log"; return $c; }
# r <file> <renumber words…> : `novadev renumber …` into <file>.json and into the log; echoes the answer as a word.
r() { local out="$dest/$1.json"; shift; echo "\$ novadev renumber $*  (in $(pwd))" >> "$log"; nd renumber "$@" > "$out" 2>&1; local c=$?; cat "$out" >> "$log"; echo "[exit $c]" >> "$log"; answer "$out"; }
# One answer of `novadev renumber …` as a word, with the reason of a refusal.
answer() {
  if ! grep -q '"error"' "$1"; then
    if grep -q '"renumbered": \[\]' "$1"; then grep -q '"left"' "$1" && echo "left ($(reason "$1"))" || echo "nothing to renumber"; else echo renumbered; fi
    return
  fi
  local why; why="$(reason "$1")"
  [ -n "$why" ] && echo "refused ($why)" || echo error
}
reason() {
  if grep -q 'that no worktree of this clone answers for' "$1"; then echo "a lock that is only a file"
  elif grep -q 'under the same name, in work there (' "$1"; then echo "another worktree shows it, in work there"
  elif grep -q 'under the same name: renumbered in one worktree, it would have two names' "$1"; then echo "another worktree shows it"
  elif grep -q 'where this branch left the default branch' "$1"; then echo "moved on the default branch: merge it in"
  elif grep -q 'is in work in ' "$1"; then echo "in work elsewhere"
  elif grep -q 'is in work here, and it is also' "$1"; then echo "in work here, and another checkout has it"
  elif grep -q 'under the same name: it is one todo' "$1"; then echo "one todo: the default branch has it"
  elif grep -q 'nothing holds its number twice' "$1"; then echo "one todo: another place has it, no number held twice"
  elif grep -q 'it is one batch' "$1"; then echo "one batch"
  elif grep -q 'Merge the default branch in first' "$1"; then echo "merge the default branch in first"
  fi
}
# How many todos `novadev status` on main lists as in work.
inwork() { ( cd "$root" && nd status 2>/dev/null | sed -n 's/^in work — \([0-9]*\) .*/\1/p' | head -1 ) | grep . || echo 0; }
# The todo folders of the batch in this checkout, on one line.
names() { ls ".novadev/todos/${1:-$batch}" 2>/dev/null | grep '^[0-9]' | tr '\n' ' ' | sed 's/ $//'; }
# The PROBLEM lines of `novadev sync --check` here, into the log; echoes their count.
problems() { nd sync --check > "$dest/check.txt" 2>&1; local c=$?; { echo "\$ novadev sync --check  (in $(pwd))"; grep "✗\|sync --check:" "$dest/check.txt"; echo "[exit $c]"; } >> "$log"; grep -c "^  ✗" "$dest/check.txt"; }
ci() { git add -A && git commit -q -m "$1" >/dev/null 2>&1; }
to_of() { sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/$1.json" | head -1; }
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
own() { mkdir -p ".novadev/todos/${2:-$batch}/$1" && printf '# prompt — %s\n\n## A thing\n\nBy hand.\n' "${1#*-}" > ".novadev/todos/${2:-$batch}/$1/prompt.md"; }
pause_json() { echo '{ "phase": 3, "stopped": "half way", "next": "the other half" }' > "$dest/pause.json"; }
# A paused lock that is only a FILE on main: taken in worktree w, paused, committed, merged, the worktree removed.
travelled() {
  wt w; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
  pause_json; x nd work pause "$batch/01-first-thing" "$dest/pause.json"
  nd sync >> "$log" 2>&1; ci "w: paused"
  ( cd "$root" && x nd worktree merge w --yes; x nd worktree remove w )
  cd "$root"
}
# s and s2: branch s makes <its own thing>, committed; a second worktree s2 is made from branch s.
two_of_one_branch() { wt s; in_ s; "$@"; ci "s: its own"; ( cd "$root" && x git worktree add -q -b s2 "$root-worktrees/s2" s ); }

for name in $cases; do
  case "$name" in
    holder)
      fresh holder; wt w; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      echo "holder: $(r holder todo "$batch/01-first-thing"); in work on main: $(inwork)" ;;
    elsewhere)
      fresh elsewhere; wt w; wt a; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      in_ a; echo "elsewhere: $(r elsewhere todo "$batch/01-first-thing"); in work on main: $(inwork)" ;;
    batch-lock)
      fresh batch-lock; wt w; wt a; in_ w; x nd work start "$batch" --agent claude-code/the-holder
      in_ a; echo "batch-lock: a todo of it: $(r batch-lock todo "$batch/02-second-thing"); the batch: $(r batch-lock-b batch "$batch")" ;;
    paused)
      fresh paused; wt w; wt a; in_ w; x nd work start "$batch/01-first-thing" --agent claude-code/the-holder
      pause_json; x nd work pause "$batch/01-first-thing" "$dest/pause.json"
      in_ a; echo "paused: $(r paused todo "$batch/01-first-thing")" ;;
    own-todo)
      fresh own-todo; wt w; in_ w; own 05-own-thing; x nd work start "$batch/05-own-thing" --agent claude-code/the-holder
      ( cd "$root" && own 05-other-thing && git add -A && git commit -q -m "main: 05-other-thing, by hand" )
      said="$(r own-todo clashes)"; to="$(to_of own-todo)"; to="${to#*/}"
      lockname="$(sed -n 's/^todo: //p' ".novadev/todos/$batch/${to:-x}/working.md" 2>/dev/null)"
      registry="$(grep -l "${to:-x}" "$root"/.git/novadev/locks/* 2>/dev/null | wc -l)"
      x nd work stop "$batch/${to:-x}"; stopped=$?
      echo "own-todo: $said to ${to:-?}; the lock file names: ${lockname:-(no lock file there)}; registry entries that name it: $registry; \`work stop\` on the new ref: $([ "$stopped" = 0 ] && echo released || echo FAILED)" ;;
    then-start)
      fresh then-start; wt a; in_ a
      dry="$(r then-start-dry todo "$batch/02-second-thing" --dry-run)"; real="$(r then-start todo "$batch/02-second-thing")"; byn="$(r then-start-n todo "$batch/02")"
      x nd work start "$batch/03-second-thing" --agent claude-code/session-in-a
      ( cd "$root" && x nd work start "$batch/02-second-thing" --agent claude-code/session-on-main )
      echo "then-start: dry run: $dry; by folder: $real; by number: $byn; todos in the worktree: $(names); then started on main under its name — in work on main: $(inwork) (1 todo)" ;;
    sibling)
      fresh sibling; two_of_one_branch own 04-own-thing
      in_ s2; dry="$(r sibling-dry todo "$batch/04-own-thing" --dry-run)"; real="$(r sibling todo "$batch/04-own-thing")"; byn="$(r sibling-n todo "$batch/04")"
      x nd work start "$batch/05-own-thing" --agent claude-code/session-in-s2
      in_ s; x nd work start "$batch/04-own-thing" --agent claude-code/session-in-s
      echo "sibling: dry run: $dry; by folder: $real; by number: $byn; todos in the second worktree: $(cd "$root-worktrees/s2" && names); then started in the first — in work on main: $(inwork) (1 todo)" ;;
    parked-branch)
      fresh parked-branch; wt s; in_ s; own 04-own-thing; ci "s: 04-own-thing"; git branch parked s
      nobody_dry="$(r parked-branch-dry todo "$batch/04-own-thing" --dry-run)"; nobody="$(r parked-branch-0 todo "$batch/04")"
      x nd work start "$batch/04-own-thing" --agent claude-code/the-holder
      held="$(r parked-branch todo "$batch/04-own-thing")"
      ( cd "$root" && x git worktree add -q "$root-worktrees/parked" parked && cd "$root-worktrees/parked" && x nd work start "$batch/04-own-thing" --agent claude-code/second-session ); second=$?
      echo "parked-branch: nobody holds it — dry run: $nobody_dry; by number: $nobody; held by its maker: $held; the branch checked out afterwards and the todo started there too: $([ "$second" = 0 ] && echo taken || echo refused) — in work on main: $(inwork) (1 todo)" ;;
    paused-travels)
      fresh paused-travels; travelled
      reg="$(ls "$root/.git/novadev/locks" 2>/dev/null | wc -l)"
      main_dry="$(r paused-travels-main-dry todo "$batch/01-first-thing" --dry-run)"; main_real="$(r paused-travels-main todo "$batch/01-first-thing")"
      wt b; in_ b; b_dry="$(r paused-travels-dry todo "$batch/01-first-thing" --dry-run)"; b_real="$(r paused-travels todo "$batch/01-first-thing")"
      echo "paused-travels: registry locks after the merge and the removal: $reg (the lock is a file on main); on main — dry run: $main_dry; real: $main_real; in a new worktree — dry run: $b_dry; real: $b_real; git status lines on main and in the worktree: $(git -C "$root" status --short | wc -l) and $(git status --short | wc -l); todos: $(names)" ;;
    dead-worktree)
      fresh dead-worktree; wt dead; wt a; in_ dead; x nd work start "$batch/01-first-thing" --agent claude-code/dead-session
      cd "$root"; rm -rf "$root-worktrees/dead"
      in_ a; first="$(r dead-worktree todo "$batch/01-first-thing")"
      says_gone="$(grep -c -i 'gone\|no longer\|deleted\|missing' "$dest/dead-worktree.json")"
      stop="$(nd work stop "$batch/01-first-thing" --take 2>&1 | grep -c 'no lock to release')"; left1="$(ls "$root/.git/novadev/locks" | wc -l)"
      ( cd "$root" && x nd worktree remove dead ); left2="$(ls "$root/.git/novadev/locks" 2>/dev/null | wc -l)"
      echo "dead-worktree: $first; the refusal says the worktree is gone: $([ "$says_gone" -gt 0 ] && echo yes || echo no); \`work stop --take\` there says 'no lock to release': $([ "$stop" -gt 0 ] && echo yes || echo no) (locks left: $left1); after \`novadev worktree remove dead\`: locks left $left2, the renumbering: $(r dead-worktree-2 todo "$batch/01-first-thing" --dry-run)" ;;
    exception|exception-window|exception-held)
      fresh "$name"; two_of_one_branch own 04-own-thing
      ( cd "$root" && own 04-other-thing && ci "main: 04-other-thing, by hand" )
      [ "$name" = exception-held ] && { in_ s2; x nd work start "$batch/04-own-thing" --agent claude-code/session-in-s2; }
      in_ s; before="$(problems)"
      if [ "$name" = exception-held ]; then
        first="$(r "$name" clashes)"; first_batch="$(r "$name-batch" batch "$batch")"
        in_ s2; holder="$(r "$name-holder" clashes)"; holder_todo="$(r "$name-holder-todo" todo "$batch/04-own-thing")"
        x nd work stop "$batch/04-own-thing"; after_stop="$(r "$name-after-stop" clashes --dry-run)"
        echo "$name: the second worktree has the todo in work; problems in the first: $before; \`renumber clashes\` in the first: $first (\`renumber batch\` there: $first_batch); in the holder's: $holder (\`renumber todo\` there: $holder_todo); after \`novadev work stop\` there, the dry run: $after_stop"
        continue
      fi
      dry="$(r "$name-dry" clashes --dry-run)"; said="$(r "$name" clashes)"
      to="$(to_of "$name")"; to="${to#*/}"
      word="$(grep -c 'under its old number, until that is merged with this' "$dest/$name.json")"
      nd sync >> "$log" 2>&1
      if [ "$name" = exception-window ]; then
        ( in_ s2; x nd work start "$batch/04-own-thing" --agent claude-code/session-in-s2 ); old=$?
        x nd work start "$batch/${to:-x}" --agent claude-code/session-in-s; new=$?
        window="$(inwork)"
        ( cd "$root" && nd status >> "$log" 2>&1 )
        ci "s: renumbered, in work"; ( in_ s2; ci "s2: in work under the old name" )
        in_ s2; x git merge --no-edit s; merged=$?
        echo "$name: \`renumber clashes\` in the first: $said to ${to:-?}; then work started on the old name in the second ($([ "$old" = 0 ] && echo taken || echo refused)) and on the new name in the first ($([ "$new" = 0 ] && echo taken || echo refused)) — in work on main: $window (1 todo); the second then merges the first: $([ "$merged" = 0 ] && echo clean || echo "CONFLICT — $(grep -m1 "^CONFLICT" "$log" | cut -c1-160)"); todo folders in the second: $(names)"
        continue
      fi
      ci "s: renumbered"; after="$(problems)"
      in_ s2; s2_says="$(problems)"; x git merge -q --no-edit s; merged=$?; nd sync >> "$log" 2>&1; ci "s2: sync"; s2_names="$(names)"
      tip="$(git -C "$root" rev-parse HEAD)"; ( cd "$root" && x nd worktree merge s --yes; x nd worktree merge s2 --yes )
      echo "$name: problems in the first: $before; \`renumber clashes\` dry run: $dry; real: $said to ${to:-?}; a word in \`next\` about the second: $([ "$word" -gt 0 ] && echo yes || echo NO); problems after: $after; problems in the second before it merges the first: $s2_says; it merges the first ($([ "$merged" = 0 ] && echo clean || echo CONFLICT)): $s2_names; both merged to main ($([ "$tip" = "$(git -C "$root" rev-parse HEAD)" ] && echo "nothing landed" || echo landed)): $(cd "$root" && names)" ;;
    exception-batch|exception-batch-held)
      fresh "$name"; wt s; in_ s
      echo '{ "parts": [ { "slug": "s-thing", "title": "A thing of s", "request": "x" } ] }' > "$dest/s.json"
      mine="$(nd file-todo file "$dest/s.json" --new-batch | sed -n 's|.*"ref": "\(.*\)/01-s-thing".*|\1|p')"; ci "s: its own batch $mine"
      ( cd "$root" && x git worktree add -q -b s2 "$root-worktrees/s2" s )
      ( cd "$root" && own 01-main-thing "$mine" && ci "main: another batch of the name $mine, by hand" )
      [ "$name" = exception-batch-held ] && { in_ s2; x nd work start "$mine/01-s-thing" --agent claude-code/session-in-s2; }
      in_ s; before="$(problems)"; dry="$(r "$name-dry" clashes --dry-run)"; said="$(r "$name" clashes)"
      to="$(to_of "$name")"
      word="$(grep -c 'under its old name, until that is merged with this' "$dest/$name.json")"
      nd sync >> "$log" 2>&1
      if [ "$name" = exception-batch-held ]; then
        lockword="$(grep -c 'is in work\|its lock\|a lock in' "$dest/$name.json")"
        x nd work start "${to:-x}/01-s-thing" --agent claude-code/session-in-s; new=$?
        ( cd "$root" && nd status >> "$log" 2>&1 )
        echo "$name: the second worktree has a todo of the batch in work; \`renumber clashes\` in the first: $said${to:+ to $to}; a word about the lock in the answer: $([ "$lockword" -gt 0 ] && echo yes || echo NO); then \`work start\` on the todo under the new batch name in the first: $([ "$new" = 0 ] && echo taken || echo refused) — in work on main: $(inwork) (1 todo)"
        continue
      fi
      ci "s: renamed"; after="$(problems)"
      in_ s2; s2_says="$(problems)"; x git merge -q --no-edit s; merged=$?; nd sync >> "$log" 2>&1; ci "s2: sync"
      echo "$name: problems in the first: $before; \`renumber clashes\` dry run: $dry; real: $said${to:+ to $to}; a word in \`next\` about the second: $([ "$word" -gt 0 ] && echo yes || echo NO); problems after: $after; problems in the second before it merges the first: $s2_says; it merges the first ($([ "$merged" = 0 ] && echo clean || echo CONFLICT)): batches of today there: $(ls .novadev/todos | grep "^$B" | tr '\n' ' ')" ;;
    main-shared)
      fresh main-shared; own 02-twin-thing; ci "main: 02-twin-thing, merged with the number 02 (by hand)"
      wt a; wt b; wt c
      cd "$root"; action="$(nd sync 2>&1 | grep -c 'share the number 02')"
      said="$(r main-shared todo "$batch/02-twin-thing")"; to="$(to_of main-shared)"; to="${to#*/}"
      word="$(grep -c 'under its old number, until that is merged with this' "$dest/main-shared.json")"
      nd sync >> "$log" 2>&1; ci "main: 02-twin-thing renumbered"
      in_ a
      if [ "${OWN:-0}" = 1 ]; then own "${to%%-*}-own-thing"; ci "a: ${to%%-*}-own-thing, its own, by hand (OWN=1)"; fi
      before="$(problems)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | grep -o 'Renumber yours on this branch[^(]*' | head -1)"; first="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-260)"
      doc="$(nd doctor 2>&1 | tee -a "$log" | grep -c '^  ✗')"; stale_todo="$(r main-shared-a-todo todo "$batch/02-twin-thing" --dry-run)"
      would="$(r main-shared-a clashes --dry-run)"; would_to="$(to_of main-shared-a)"; would_to="${would_to#*/}"
      ( cd "$root" && x nd worktree sync a ); after="$(problems)"; a_names="$(names)"
      # A second worktree does what its line says, then asks for the merge.
      in_ b; obey="$(r main-shared-b clashes)"; obey_to="$(to_of main-shared-b)"; obey_to="${obey_to#*/}"; nd sync >> "$log" 2>&1; ci "b: renumbered, as its PROBLEM line said"
      tip="$(git -C "$root" rev-parse HEAD)"; ( cd "$root" && x nd worktree merge b --yes )
      echo "main-shared: \`novadev sync\` on main names the two (action): $([ "$action" -gt 0 ] && echo yes || echo no); \`renumber todo\` on main: $said to ${to:-?}; a word in \`next\` about the worktrees: $([ "$word" -gt 0 ] && echo yes || echo NO). In a worktree that still carries the old number$([ "${OWN:-0}" = 1 ] && echo " (OWN=1: and its own ${to%%-*}-own-thing)"), before it syncs: problems $before${first:+ — \"$first…\"}; doctor ✗ $doc; \`renumber todo $batch/02-twin-thing --dry-run\` there: $stale_todo; \`renumber clashes --dry-run\` there: $would${would_to:+ to $would_to (main: $to)}; after \`novadev worktree sync\`: problems $after, todos: $a_names. A second worktree that does what its line says: $obey${obey_to:+ to $obey_to}; \`novadev worktree merge\` then: $([ "$tip" = "$(git -C "$root" rev-parse HEAD)" ] && echo "nothing landed$(grep -q 'would conflict' "$log" && echo ' (it would conflict)')" || echo "landed — main's todos: $(cd "$root" && names)")" ;;
    take-start)
      fresh take-start; travelled; wt b
      cd "$root"; refused="$(r take-start-0 todo "$batch/01-first-thing")"
      x nd work start "$batch/01-first-thing" --take --agent claude-code/session-on-main; took=$?
      with_b="$(r take-start-1 todo "$batch/01-first-thing")"
      x nd worktree remove b
      alone="$(r take-start-2 todo "$batch/01-first-thing")"; to="$(to_of take-start-2)"; to="${to#*/}"
      echo "take-start: on main: $refused; \`work start … --take\`: $([ "$took" = 0 ] && echo "taken (resumed)" || echo FAILED); \`renumber todo\` on main then, while a worktree carries the todo: $with_b; with no other checkout: $alone${to:+ to $to; the lock file names: $(sed -n 's/^todo: //p' ".novadev/todos/$batch/$to/working.md" 2>/dev/null || echo none), registry entries that name it: $(grep -l "$to" "$root"/.git/novadev/locks/* 2>/dev/null | wc -l)}; in work on main: $(inwork)" ;;
    take-stop)
      fresh take-stop; travelled; wt b
      cd "$root"; refused="$(r take-stop-0 todo "$batch/01-first-thing")"
      x nd work stop "$batch/01-first-thing" --take; stopped=$?; left="$(ls ".novadev/todos/$batch/01-first-thing/working.md" 2>/dev/null | wc -l)"
      in_ b; in_b="$(r take-stop-b todo "$batch/01-first-thing")"
      cd "$root"; ci "main: the lock ended"; said="$(r take-stop-1 todo "$batch/01-first-thing")"; to="$(to_of take-stop-1)"; to="${to#*/}"
      word="$(grep -c 'under its old number, until that is merged with this' "$dest/take-stop-1.json")"
      echo "take-stop: on main: $refused; \`work stop … --take\`: $([ "$stopped" = 0 ] && echo "released (working.md left there: $left)" || echo FAILED); \`renumber todo\` in a worktree that still has the lock file: $in_b; on main: $said${to:+ to $to}; a word in \`next\` about who still has the old number: $([ "$word" -gt 0 ] && echo yes || echo NO); in work on main: $(inwork)" ;;
    clone)
      fresh clone
      echo '{ "parts": [ { "slug": "whole-thing", "title": "A thing of a batch held whole", "request": "x" } ] }' > "$dest/whole.json"
      whole="$(nd file-todo file "$dest/whole.json" --new-batch | sed -n 's|.*"ref": "\(.*\)/01-whole-thing".*|\1|p')"
      x nd work start "$batch/01-first-thing" --agent claude-code/session-on-the-first-machine
      x nd work start "$batch/02-second-thing" --agent claude-code/session-on-the-first-machine; pause_json; x nd work pause "$batch/02-second-thing" "$dest/pause.json"
      x nd work start "$whole" --agent claude-code/session-on-the-first-machine
      ci "main: three locks committed (a todo in work, a todo paused, a batch held whole)"
      x git clone -q "$root" "$dest/clone-second-machine"; cd "$dest/clone-second-machine"
      git config user.name 'novadev tester'; git config user.email 'tester@example.invalid'
      status="$(nd status 2>/dev/null | sed -n 's/^in work — \([0-9]*\) .*/\1/p' | head -1)"; nd status >> "$log" 2>&1
      a="$(r clone-working-dry todo "$batch/01-first-thing" --dry-run)"; a2="$(r clone-working todo "$batch/01-first-thing")"
      b="$(r clone-paused todo "$batch/02-second-thing")"; c="$(r clone-whole todo "$whole/01-whole-thing")"; d="$(r clone-whole-batch batch "$whole")"
      echo "clone: a \`git clone\` of a copy with three committed locks (registry entries in the clone: $(ls .git/novadev/locks 2>/dev/null | wc -l)): \`novadev status\` there says in work: ${status:-0}; \`renumber todo\` on the todo in work — dry run: $a; real: $a2; on the paused todo: $b; on a todo of the batch held whole: $c; \`renumber batch\` on that batch: $d; git status lines: $(git status --short | wc -l)"
      x nd work stop "$whole" --take; stopped=$?
      e="$(r clone-whole-batch-2 batch "$whole")"; to="$(to_of clone-whole-batch-2)"
      echo "clone, then: \`work stop $whole --take\` in the clone: $([ "$stopped" = 0 ] && echo released || echo FAILED); \`renumber batch\` again: $e${to:+ to $to}; a working.md left in the batch: $(ls ".novadev/todos/${to:-$whole}/working.md" 2>/dev/null | wc -l); \`novadev status\` in work: $(nd status 2>/dev/null | sed -n 's/^in work — \([0-9]*\) .*/\1/p' | head -1)" ;;
    batch-twin-held|batch-own-lock|batch-added-elsewhere)
      fresh "$name"
      # The doctor's state on main: the archive has a batch of this name too (made by hand, committed).
      mkdir -p ".novadev/archive/${B:0:4}/todos/$batch/01-old-thing"; printf '# prompt — old-thing\n\nAn archived todo of another batch of this name.\n' > ".novadev/archive/${B:0:4}/todos/$batch/01-old-thing/prompt.md"
      printf '# ai_completed — old-thing\n\n**Date:** %s\n**Feature:** none — a fixture\n\n## What I did\nA fixture.\n\n## Placement\nnothing new placed\n' "$B" > ".novadev/archive/${B:0:4}/todos/$batch/01-old-thing/ai_completed.md"
      ci "main: an archived batch of the name $batch too (by hand)"
      doctor_says="$(nd doctor 2>&1 | grep -c 'already exists — this name is taken')"
      case "$name" in
        batch-twin-held)
          wt w --todo "$batch/02-second-thing"; in_ w; x nd work start "$batch/02-second-thing" --agent claude-code/the-holder
          cd "$root"; dry="$(r "$name-dry" batch "$batch" --dry-run)"; real="$(r "$name" batch "$batch")"; moved="$(ls -d ".novadev/todos/$batch" 2>/dev/null | wc -l)"
          ( in_ w; x nd work stop "$batch/02-second-thing" )
          cd "$root"; again="$(r "$name-2" batch "$batch")"; to="$(to_of "$name-2")"
          echo "$name: doctor on main names the state: $([ "$doctor_says" -gt 0 ] && echo yes || echo no); a worktree has $batch/02-second-thing in work; \`renumber batch\` on main — dry run: $dry; real: $real (todos/$batch still there: $moved); after \`work stop\` there: $again${to:+ to $to}; in work on main: $(inwork)" ;;
        batch-own-lock)
          x nd work start "$batch" --agent claude-code/session-on-main
          said="$(r "$name" batch "$batch")"; to="$(to_of "$name")"
          wfile="$(ls ".novadev/todos/${to:-x}/working.md" 2>/dev/null | wc -l)"; lockname="$(grep -o -m1 "$B"'_[0-9]*' ".novadev/todos/${to:-x}/working.md" 2>/dev/null | head -1)"
          registry="$(grep -l "${to:-x}" "$root"/.git/novadev/locks/* 2>/dev/null | wc -l)"
          x nd work stop "${to:-x}"; stopped=$?
          echo "$name: main holds the whole batch and renames it: $said${to:+ to $to}; working.md in the new folder before \`work stop\`: $wfile${lockname:+ (the first batch name in it: $lockname)}; registry entries that name the new name: $registry; \`work stop ${to:-?}\`: $([ "$stopped" = 0 ] && echo released || echo FAILED); in work on main: $(inwork)" ;;
        batch-added-elsewhere)
          wt w; in_ w; own 03-w-own; ci "w: 03-w-own, its own todo of $batch"; x nd work start "$batch/03-w-own" --agent claude-code/the-holder
          cd "$root"; dry="$(r "$name-dry" batch "$batch" --dry-run)"; real="$(r "$name" batch "$batch")"; to="$(to_of "$name")"
          lockword="$(grep -c '03-w-own' "$dest/$name.json")"
          nd sync >> "$log" 2>&1; ci "main: $batch renamed"
          in_ w; x git merge --no-edit main; merged=$?; conflict="$(git status --short | grep -c '^\(UU\|AA\|DU\|UD\|AU\|UA\|DD\) ')"
          where="$(git status --short | grep -o "todos/[^/]*/03-w-own/[a-z_]*.md" | sort -u | tr '\n' ' ')"
          echo "$name: a worktree has its own $batch/03-w-own in work (main has no such todo); \`renumber batch\` on main — dry run: $dry; real: $real${to:+ to $to}; does the answer name 03-w-own: $([ "$lockword" -gt 0 ] && echo yes || echo NO); in work on main then: $(inwork); the worktree merges main: $([ "$merged" = 0 ] && echo clean || echo "CONFLICT ($conflict unmerged; $(grep -m1 '^CONFLICT' "$log" | cut -c1-200))")${where:+; the files of its todo: $where}" ;;
      esac ;;
    take-start-alone|take-stop-alone)
      fresh "$name"; travelled
      refused="$(r "$name-0" todo "$batch/01-first-thing")"
      offers="$(grep -o 'Resume it here\|End it\|or end it' "$dest/$name-0.json" | tr '\n' ',' | sed 's/,$//')"
      if [ "$name" = take-start-alone ]; then x nd work start "$batch/01-first-thing" --take --agent claude-code/session-on-main; else x nd work stop "$batch/01-first-thing" --take; fi; way=$?
      said="$(r "$name" todo "$batch/01-first-thing")"; to="$(to_of "$name")"; to="${to#*/}"
      echo "$name: on main, no other checkout of the todo: $refused — it offers: ${offers:-nothing}; \`work $([ "$name" = take-start-alone ] && echo start || echo stop) … --take\`: $([ "$way" = 0 ] && echo done || echo FAILED); \`renumber todo\` then: $said${to:+ to $to}; the lock file there names: $(grep -o -m1 "$batch/[0-9]*-[a-z-]*" ".novadev/todos/$batch/${to:-x}/working.md" 2>/dev/null | head -1 || true); registry entries that name it: $(grep -l "${to:-x}" "$root"/.git/novadev/locks/* 2>/dev/null | wc -l); in work on main: $(inwork)" ;;
    main-shared-feature)
      fresh main-shared-feature
      src=".novadev/knowledge/features/$(ls .novadev/knowledge/features | grep '^FEAT-' | head -1)/feature.md"
      for s_ in alpha beta; do d=".novadev/knowledge/features/FEAT-0090-$s_-thing"; mkdir -p "$d"; sed -e 's/^id: .*/id: FEAT-0090/' -e "s/^title: .*/title: The $s_ thing/" -e '/^generated: /d' -e '/^stale_after: /d' -e '/^verified/d' "$src" > "$d/feature.md"; done
      echo '{ "events": [ { "path": "features/FEAT-0090-alpha-thing/feature.md", "event": "create", "by": "claude-code/fixture", "note": "two features with one id (a landed clash)" }, { "path": "features/FEAT-0090-beta-thing/feature.md", "event": "create", "by": "claude-code/fixture", "note": "two features with one id (a landed clash)" } ] }' > "$dest/kl.json"
      x nd knowledge log "$dest/kl.json"; nd sync >> "$log" 2>&1; ci "main: two features with one id, FEAT-0090 (by hand)"
      wt stale; wt obeys
      cd "$root"; doc_main="$(nd doctor 2>&1 | grep -c 'duplicate id FEAT-0090')"
      said="$(r "$name" feature FEAT-0090-beta-thing --by claude-code/session-on-main)"; to="$(to_of "$name")"; nd sync >> "$log" 2>&1; ci "main: FEAT-0090-beta-thing renumbered"
      in_ stale; before="$(problems)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-200)"
      gate="$(cd "$root" && nd worktree gate stale 2>&1 | head -1)"; echo "$gate" >> "$log"
      doc="$(nd doctor 2>&1 | tee -a "$log" | grep -c '^  ✗')"; cl="$(r "$name-clashes" clashes --dry-run)"; fr="$(r "$name-stale" feature FEAT-0090-beta-thing --dry-run)"; fr_to="$(to_of "$name-stale")"
      in_ obeys; ob="$(r "$name-obeys" feature FEAT-0090-beta-thing --by claude-code/session-in-obeys)"; ob_to="$(to_of "$name-obeys")"; nd sync >> "$log" 2>&1; ci "obeys: renumbered as its line said"
      tip="$(git -C "$root" rev-parse HEAD)"; ( cd "$root" && x nd worktree merge obeys --yes ); landed="$([ "$tip" = "$(git -C "$root" rev-parse HEAD)" ] && echo "nothing landed$(grep -q 'would conflict' "$log" && echo ' (it would conflict)')" || echo landed)"
      in_ stale; x git merge -q --no-edit main; merged=$?; nd sync --after-merge >> "$log" 2>&1; after="$(problems)"
      echo "$name: \`doctor\` on main names the pair: $([ "$doc_main" -gt 0 ] && echo yes || echo no); main renumbers FEAT-0090-beta-thing: $said${to:+ to $to}. In stale, which added nothing, before it syncs: problems $before${line:+ — \"$line…\"}; the gate: $gate; doctor ✗ $doc; \`renumber clashes --dry-run\`: $cl; \`renumber feature FEAT-0090-beta-thing --dry-run\`: $fr${fr_to:+ to $fr_to}. A second worktree that does what its line says: $ob${ob_to:+ to $ob_to}; \`novadev worktree merge\` then: $landed. stale merges main instead ($([ "$merged" = 0 ] && echo clean || echo CONFLICT)): problems $after" ;;
    parked-exception)
      fresh parked-exception; wt s; in_ s; own 04-own-thing
      echo '{ "parts": [ { "slug": "s-thing", "title": "A thing of s", "request": "x" } ] }' > "$dest/s.json"
      mine="$(nd file-todo file "$dest/s.json" --new-batch | sed -n 's|.*"ref": "\(.*\)/01-s-thing".*|\1|p')"; ci "s: 04-own-thing and its own batch $mine"
      git branch parked s
      ( cd "$root" && own 04-other-thing && own 01-main-thing "$mine" && ci "main: 04-other-thing and another batch of the name $mine, by hand" )
      before="$(problems)"; dry="$(r "$name-dry" clashes --dry-run)"; said="$(r "$name" clashes)"
      named="$(grep -c 'on branch parked' "$dest/$name.json")"; tos="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/$name.json" | sort -u | tr '\n' ' ')"
      nd sync >> "$log" 2>&1; ci "s: renumbered"; after="$(problems)"
      tip="$(git -C "$root" rev-parse HEAD)"; ( cd "$root" && x nd worktree merge s --yes )
      echo "$name: problems in s: $before; \`renumber clashes\` dry run: $dry; real: $said → $tos; \`next\` names the branch parked: $([ "$named" -gt 0 ] && echo "yes ($named line(s))" || echo NO); problems after: $after; \`novadev worktree merge s\`: $([ "$tip" = "$(git -C "$root" rev-parse HEAD)" ] && echo "nothing landed" || echo landed) — main: todos $(cd "$root" && names), batches of today $(ls "$root/.novadev/todos" | grep "^$B" | tr '\n' ' ')" ;;
    exception-way-on)
      fresh exception-way-on; two_of_one_branch own 04-own-thing
      ( in_ s2; mkdir -p .novadev/sparks; echo "# A spark of s2" > .novadev/sparks/s2-spark.md; ci "s2: a spark of its own" )
      ( cd "$root" && own 04-other-thing && ci "main: 04-other-thing, by hand" )
      in_ s; before="$(problems)"; first="$(r "$name-0" clashes)"; advice="$(grep -o 'bring what that one holds[^"]*' "$dest/$name-0.json" | head -1 | cut -c1-260)"
      x git merge --no-edit s2; m1=$?
      ( cd "$root" && x nd worktree remove s2 ); rm1=$?
      [ "$rm1" = 0 ] || x git worktree remove "$root-worktrees/s2"
      said="$(r "$name" clashes)"; to="$(to_of "$name")"; to="${to#*/}"; next_s2="$(grep -c 's2' "$dest/$name.json")"
      nd sync >> "$log" 2>&1; ci "s: renumbered"; after="$(problems)"
      tip="$(git -C "$root" rev-parse HEAD)"; ( cd "$root" && x nd worktree merge s --yes )
      echo "$name: problems in s: $before; \`renumber clashes\` there: $first — the way on: \"$advice\"; followed: \`git merge s2\` $([ "$m1" = 0 ] && echo clean || echo CONFLICT), \`novadev worktree remove s2\` $([ "$rm1" = 0 ] && echo done || echo "refused — \`git worktree remove\` instead"); then \`renumber clashes\`: $said${to:+ to $to}; \`next\` names s2 (the branch, still there): $([ "$next_s2" -gt 0 ] && echo yes || echo no); problems after: $after; \`novadev worktree merge s\`: $([ "$tip" = "$(git -C "$root" rev-parse HEAD)" ] && echo "nothing landed" || echo landed) — main's todos: $(cd "$root" && names); the spark of s2 on main: $(ls "$root/.novadev/sparks/s2-spark.md" 2>/dev/null | wc -l)" ;;
    *) echo "lock-cases.sh: no case \"$name\" — the cases: $all" >&2; exit 2 ;;
  esac
done
