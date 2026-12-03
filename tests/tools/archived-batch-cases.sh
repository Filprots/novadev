#!/usr/bin/env bash
# A batch the default branch has ARCHIVED, and what a task branch still has of that name — the cases of round
# rev 4 of FEAT-0025, each built in a fresh throw-away copy, with ONE line per case that says what happened:
#
#   tests/tools/archived-batch-cases.sh <new folder> [<case>…]        no case named: all of them
#
# Every copy (tests/tools/copy-project.sh of this checkout) gets on main an OPEN batch of today with one todo
# `01-open-thing`, committed, and then worktrees. Worktree `alpha` adds `02-alpha-work` to that batch and is merged;
# main records what is open and archives the batch (`novadev archive <batch>`), committed. Two questions:
# does a batch NAME that is in todos/ and in the archive LAND on main (`novadev worktree merge`), and is a
# worktree that added nothing called a clash?
#
#   two-todos        worktree beta adds TWO todos to the archived batch — `02-beta-work` (a number the archived
#                    batch has) and `03-beta-more` (a free one) — with records, a spark and a test task (of the
#                    first feature of the tree) that name the batch, todos of the archived batch and its own. The check before and after `git merge
#                    main`, `renumber clashes`, tests/tools/renumber-check.ts, the merge → two names must land
#   same-folder      a second batch of the same NAME (nothing shared) whose only todo has the FOLDER NAME of a
#                    todo of the archived batch (two clones, one brief)          → must not land (rev 4: it lands)
#   same-folder-cure the same, landed with plain `git merge`; then `novadev renumber batch` on main: is a file of
#                    the ARCHIVED batch rewritten?                                → must not (rev 4: it is)
#   same-folder-two  (round rev 5) the second batch of the name holds TWO todos — 02-alpha-work (alpha's folder
#                    name) and 03-beta-new — with records and a spark that name the batch, the shared full ref and
#                    its own; beta merges main, then the cure: first with the stale worktree alpha still carrying
#                    the archived batch (rev 5: refused, "also in worktree alpha"), then after `novadev worktree
#                    sync alpha`; renumber-check.ts, the archive's diff, the merge         → two names must land
#   same-folder-held (round rev 5) like same-folder, but beta's todo has the folder name 01-open-thing, and the stale
#                    worktree alpha has that todo (open in its stale copy) IN WORK: beta merges main, then every way
#                    out of the refused cure — `renumber clashes`, `novadev worktree sync alpha`, `novadev worktree
#                    remove alpha`, `work stop` in alpha — each followed by the cure     → a dead end?
#   stale            a worktree that only still carries the archived batch                        → no problem
#   stale-renumbered main renumbered a todo of the batch (`novadev renumber todo`) and THEN archived it; a
#                    worktree still carries the todo under its old number, and added nothing     → no problem?
#   stale-removed    main took a todo out of the batch (`git rm`) and then archived it; a worktree still carries
#                    that todo, and added nothing                                               → no problem?
#   renamed-on-main  the two names are on main already (plain `git merge`), a worktree `late` is made from that
#                    state, then main cures it (`novadev renumber batch`): what does `late` say, and does its
#                    advice work? A second worktree does what the line says, then `novadev worktree merge`
#                                                                                               → merge, not rename
#   branch-archives  the task branch archives its OWN batch of the same name (`novadev archive`) before the merge:
#                    one archive folder then holds the todos of both?                           → must not land
#   file-in-shared   beta adds a FILE to a todo of the shared batch that main archived, and a todo of its own: the
#                    line says "merge the default branch in first" — does that merge go through? (round rev 5: the
#                    line is then FOLLOWED: the file moved where the line says, the merge committed, `novadev sync
#                    --after-merge`, `renumber clashes`, `novadev worktree merge beta`, main's check and archive)
#
# Round rev 5: the four stale cases (stale-renumbered, stale-removed, renamed-on-main, and lock-cases.sh main-shared)
# also say what the stale worktree answers BEFORE it syncs — `novadev doctor`, `renumber clashes --dry-run`, and
# `renumber todo|batch … --dry-run` on what main changed — and with OWN=1 in the environment the stale worktree
# first adds a todo of its OWN to that batch, by hand (a real clash beside a stale carry: it must still be said).
#
# The whole output of every command is kept in <new folder>/<case>.log. The CLI is this checkout's bin/novadev.ts.
# It writes only under <new folder>.
set -uo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cli="$here/../../bin/novadev.ts"
dest="${1:?usage: archived-batch-cases.sh <new folder> [<case>…]}"
shift
mkdir -p "$dest"
dest="$(cd "$dest" && pwd)"
all="two-todos same-folder same-folder-cure same-folder-two same-folder-held stale stale-renumbered stale-removed renamed-on-main branch-archives file-in-shared"
cases="${*:-$all}"
actor="${ACTOR:-claude-code/claude-fable-5-2-tester}"  # the tester: ACTOR=<actor> in the environment
nd() { bun "$cli" "$@"; }
# x <words…> : run in the log, with the command and its exit code
x() { echo "\$ $*" >> "$log"; "$@" >> "$log" 2>&1; local c=$?; echo "[exit $c]" >> "$log"; return $c; }
note() { echo "--- $*" >> "$log"; }
ci() { git add -A && git commit -q -m "$1" >/dev/null 2>&1; }
todo() { mkdir -p ".novadev/todos/$batch/$1" && printf '# prompt — %s\n\n## A thing\n\n%s\n' "${1#*-}" "${2:-By hand.}" > ".novadev/todos/$batch/$1/prompt.md"; }
rec() { printf '# ai_completed — %s\n\n**Date:** %s\n**Feature:** none — a fixture\n\n## What I did\nA fixture.%s\n\n## Placement\nnothing new placed\n' "${1#*-}" "$(date +%F)" "${2:+ $2}" > ".novadev/todos/$batch/$1/ai_completed.md"; }
in_() { cd "$root-worktrees/$1"; }
wt() { ( cd "$root" && x nd worktree create "$@" ); }
# The PROBLEM lines of `novadev sync --check` here, into the log; echoes their count.
problems() { nd sync --check > "$dest/check.txt" 2>&1; local c=$?; { echo "\$ novadev sync --check  (in $(pwd))"; grep "✗\|sync --check:" "$dest/check.txt"; echo "[exit $c]"; } >> "$log"; grep -c "^  ✗" "$dest/check.txt"; }
# The batch names main holds in todos/ AND in its archive.
twice() { ( cd "$root" && for b in $(ls .novadev/todos | grep '^20'); do ls -d .novadev/archive/*/todos/"$b" >/dev/null 2>&1 && printf '%s ' "$b"; done ); }
# land <worktree> : `novadev worktree merge <worktree> --yes` from main; echoes "landed" or "nothing landed".
land() { local tip; tip="$(git -C "$root" rev-parse HEAD)"; ( cd "$root" && x nd worktree merge "$1" --yes ); [ "$tip" = "$(git -C "$root" rev-parse HEAD)" ] && echo "nothing landed" || echo "landed"; }
fresh() { # <case> [<worktree made BEFORE main has the batch>…] : the copy; main gets the open batch; sets root, batch, log
  root="$dest/$1"; log="$dest/$1.log"; : > "$log"
  "$here/copy-project.sh" "$here/../.." "$root" >> "$log" 2>&1
  cd "$root"
  local early; for early in "${@:2}"; do wt "$early"; done
  echo '{ "parts": [ { "slug": "open-thing", "title": "An open thing", "request": "An open todo of today (a fixture)." } ] }' > "$dest/open.json"
  batch="$(nd file-todo file "$dest/open.json" --new-batch | sed -n 's|.*"ref": "\(.*\)/01-open-thing".*|\1|p')"
  ci "main: an open batch of today ($batch/01-open-thing)"
}
# alpha adds 02-alpha-work to the batch and is merged; main records the rest and archives the batch.
alpha_then_archive() {
  wt alpha
  in_ alpha; todo 02-alpha-work "The alpha work."; rec 02-alpha-work "The alpha work. See \`$batch\`, \`$batch/02-alpha-work\`, \`$batch/02\` and \`$batch/01-open-thing\`."; nd sync >> "$log" 2>&1; ci "alpha: $batch/02-alpha-work"
  cd "$root"; x git merge -q --no-edit alpha; nd sync --after-merge >> "$log" 2>&1
  "${1:-true}"
  rec 01-open-thing "The open thing, done on main. See \`$batch/01\`."
  nd sync >> "$log" 2>&1; x nd archive "$batch"; nd sync >> "$log" 2>&1
  ci "main: $batch finished and archived"
}
# said <renumber words…> : `novadev renumber …` into the log; echoes the answer as a few words.
said() {
  local out; out="$(nd renumber "$@" 2>&1)"; { echo "\$ novadev renumber $*  (in $(pwd))"; echo "$out"; } >> "$log"
  if echo "$out" | grep -q '"error"'; then
    echo "refused ($(echo "$out" | grep -o 'it has been archived since\|it has been renamed or removed since\|it has been renumbered, renamed, archived or removed since\|is also in worktree\|is also on the default branch\|is in work\|that no worktree of this clone answers for' | head -1))"
  elif echo "$out" | grep -q '"renumbered": \[\]'; then echo "nothing"
  else echo "renumbered → $(echo "$out" | sed -n 's|.*"to": "\(.*\)".*|\1|p' | head -1)"; fi
}
# look <kind> <name> : what this (stale) worktree answers before it syncs.
look() { local d; d="$(nd doctor 2>&1 | tee -a "$log" | grep -c '^  ✗')"; echo "doctor ✗ $d; \`renumber clashes --dry-run\`: $(said clashes --dry-run); \`renumber $1 $2 --dry-run\`: $(said "$1" "$2" --dry-run)"; }
# own_todo <folder> : with OWN=1, a todo of this worktree's own in the batch, by hand, committed.
own_todo() { [ "${OWN:-0}" = 1 ] || return 0; todo "$1" "A todo of this worktree's own."; rec "$1" ""; nd sync >> "$log" 2>&1; ci "$(basename "$PWD"): $batch/$1, its own (OWN=1)"; }
own_word() { [ "${OWN:-0}" = 1 ] && echo " (OWN=1: it also added $1 by hand)"; }
merge_main() { x git merge -q --no-edit main; local c=$?; nd sync --after-merge >> "$log" 2>&1; return $c; }

for name in $cases; do
  case "$name" in
    two-todos)
      fresh two-todos; wt beta; alpha_then_archive
      in_ beta
      todo 02-beta-work "The beta work."; todo 03-beta-more "More beta work."
      rec 02-beta-work "Beta's first. The batch \`$batch\`; the archived batch's todos \`$batch/01-open-thing\` and \`$batch/01\`; its own \`$batch/02-beta-work\`, \`$batch/03-beta-more\`, \`$batch/03\`; and \`$batch/02\`, a number both batches have."
      rec 03-beta-more "Beta's second, after \`$batch/02-beta-work\`. Short: \`$batch/03\`."
      mkdir -p .novadev/sparks
      printf '# A spark of beta\n\nOutside both batches. The batch %s alone on a line.\nA todo of its own: %s/03-beta-more, and short %s/03.\nA todo of the archived batch: %s/01-open-thing, and short %s/01.\nThe number both have: %s/02; and beta'"'"'s by its folder: %s/02-beta-work.\n' "$batch" "$batch" "$batch" "$batch" "$batch" "$batch" "$batch" > .novadev/sparks/beta-spark.md
      # A test task of an existing feature gates beta's second todo: the plan's `todos:` line and the gate carry its full ref.
      feature="$(ls .novadev/knowledge/features | grep '^FEAT-' | head -1)"
      x nd totest --new "${feature%%-[a-z]*}" --todos "$batch/03-beta-more" --scope "a fixture"
      printf '# ai_needstest — beta-more\n\n**Date:** %s\n**Test:** %s\n**Feature:** %s\n**Built by:** %s\n\n## Why a tester is needed\nA fixture.\n' "$(date +%F)" "$feature" "${feature%%-[a-z]*}" "$actor" > ".novadev/todos/$batch/03-beta-more/ai_needstest.md"
      nd sync >> "$log" 2>&1; ci "beta: two todos added to $batch, records, a spark and a test task that name both batches' todos"
      before="$(problems)"; first="$(grep -c 'Merge the default branch in first' "$dest/check.txt")"
      nd renumber batch "$batch" > "$dest/two-todos-early.json" 2>&1; cat "$dest/two-todos-early.json" >> "$log"; early="$(grep -c 'Merge the default branch in first' "$dest/two-todos-early.json")"
      merge_main; merged=$?
      after="$(problems)"
      bun "$here/renumber-check.ts" baseline . "$dest/two-todos-baseline" >> "$log" 2>&1
      nd renumber clashes --dry-run > "$dest/two-todos-dry.json" 2>&1
      nd renumber clashes --by "$actor" > "$dest/two-todos.json" 2>&1; cat "$dest/two-todos.json" >> "$log"
      to="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/two-todos.json" | head -1)"
      x bun "$here/renumber-check.ts" compare "$dest/two-todos-dry.json" "$dest/two-todos.json"; same=$?
      x git diff --stat -- .novadev/archive
      nd sync >> "$log" 2>&1
      x bun "$here/renumber-check.ts" check . "$dest/two-todos.json" "$dest/two-todos-baseline"; checked=$?
      note "the spark, and beta's records, after the renumbering"; cat .novadev/sparks/beta-spark.md ".novadev/todos/${to:-x}"/*/ai_completed.md >> "$log" 2>&1
      gated="$(sed -n 's/^todos: //p' ".novadev/totest/$feature/test-plan.md" 2>/dev/null)"
      ci "beta: renumbered"; cured="$(problems)"
      landed="$(land beta)"
      echo "two-todos: problems before the merge of main: $before (says 'merge first': $([ "$first" -gt 0 ] && echo yes || echo no); \`renumber batch\` then: $([ "$early" -gt 0 ] && echo "refused, 'merge first'" || echo "NOT refused")); git merge main: $([ "$merged" = 0 ] && echo clean || echo CONFLICT); problems after it: $after; \`renumber clashes\` → ${to:-nothing renamed}; dry run = real run: $([ "$same" = 0 ] && echo yes || echo NO); renumber-check: $([ "$checked" = 0 ] && echo "every check passed" || echo "FAILED — read the log"); problems after the cure: $cured; the test task's todos: ${gated:-(none)}; then $landed; names main holds in todos/ and in the archive: $(twice | grep . || echo none)" ;;
    same-folder|same-folder-cure)
      # beta left main BEFORE the batch was made there: what it makes is ANOTHER batch of the same name, as a second
      # clone would — with one todo, of the same folder name as alpha's.
      fresh "$name" beta; alpha_then_archive
      in_ beta; todo 02-alpha-work "The same brief, in a second clone."; rec 02-alpha-work "Done in the second clone, another way. See \`$batch/02-alpha-work\`."; nd sync >> "$log" 2>&1; ci "beta: a batch of the same name with a todo of the same folder name, as a second clone would make it"
      before="$(problems)"
      if [ "$name" = same-folder ]; then
        gate="$(nd worktree gate beta 2>&1 | head -1)"; echo "$gate" >> "$log"
        landed="$(land beta)"
        ( cd "$root" && { echo "--- on main afterwards: sync --check, doctor"; nd sync --check 2>&1 | grep "✗\|sync --check:"; nd doctor 2>&1 | grep "✗\|doctor:"; } >> "$log" )
        echo "same-folder: problems in beta before the merge: $before; the gate there: $gate; \`novadev worktree merge\`: $landed; names main holds in todos/ and in the archive: $(twice | grep . || echo none)"
      else
        cd "$root"; x git merge -q --no-edit beta; nd sync --after-merge >> "$log" 2>&1; ci "main: sync after the merge"
        doctor="$(nd doctor 2>&1 | grep -c 'this name is taken')"
        nd renumber batch "$batch" > "$dest/same-folder-cure.json" 2>&1; cat "$dest/same-folder-cure.json" >> "$log"
        x git diff -- .novadev/archive
        echo "same-folder-cure: on main after a plain git merge: doctor names the command: $([ "$doctor" -gt 0 ] && echo yes || echo no); \`novadev renumber batch $batch\` → $(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/same-folder-cure.json" | head -1); files of the ARCHIVED batch it changed: $(git status --short -- .novadev/archive | grep -c "/todos/$batch/") ($(git status --short -- .novadev/archive | grep "/todos/$batch/" | sed 's|.*/todos/||' | tr '\n' ' '))"
      fi ;;
    same-folder-two)
      fresh same-folder-two beta; alpha_then_archive
      in_ beta
      todo 02-alpha-work "The same brief, in a second clone."; todo 03-beta-new "A brief only this clone has."
      rec 02-alpha-work "Done in the second clone. The batch \`$batch\`; the shared full ref \`$batch/02-alpha-work\`; its sibling \`$batch/03-beta-new\` (short \`$batch/03\`)."
      rec 03-beta-new "After \`$batch/02-alpha-work\`. Itself: \`$batch/03-beta-new\`, \`$batch/03\`."
      mkdir -p .novadev/sparks
      printf '# A spark of beta\n\nOutside both batches. The batch %s alone.\nThe shared full ref %s/02-alpha-work (either todo).\nIts own: %s/03-beta-new, short %s/03.\n' "$batch" "$batch" "$batch" "$batch" > .novadev/sparks/beta-two-spark.md
      nd sync >> "$log" 2>&1; ci "beta: a batch of the same name with 02-alpha-work (alpha's folder name) and 03-beta-new"
      before="$(problems)"; first="$(grep -c 'Merge the default branch in first' "$dest/check.txt")"
      merge_main; merged=$?
      after="$(problems)"; first_after="$(grep -c 'Merge the default branch in first' "$dest/check.txt")"
      blocked="$(nd renumber clashes --dry-run 2>&1 | tee -a "$log" | grep -c 'is also in worktree .*/alpha ')"
      ( cd "$root" && x nd worktree sync alpha )
      bun "$here/renumber-check.ts" baseline . "$dest/same-folder-two-baseline" >> "$log" 2>&1
      nd renumber clashes --dry-run > "$dest/same-folder-two-dry.json" 2>&1
      nd renumber clashes --by "$actor" > "$dest/same-folder-two.json" 2>&1; cat "$dest/same-folder-two.json" >> "$log"
      to="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/same-folder-two.json" | head -1)"
      x bun "$here/renumber-check.ts" compare "$dest/same-folder-two-dry.json" "$dest/same-folder-two.json"; same=$?
      archive_changed="$(git status --short -- .novadev/archive | wc -l)"
      nd sync >> "$log" 2>&1
      x bun "$here/renumber-check.ts" check . "$dest/same-folder-two.json" "$dest/same-folder-two-baseline"; checked=$?
      note "the spark and beta's records after the cure"; cat .novadev/sparks/beta-two-spark.md ".novadev/todos/${to:-x}"/*/ai_completed.md >> "$log" 2>&1
      ci "beta: renumbered"; cured="$(problems)"
      landed="$(land beta)"
      echo "same-folder-two: problems before the merge of main: $before (says 'merge first': $([ "$first" -gt 0 ] && echo yes || echo no)); git merge main: $([ "$merged" = 0 ] && echo clean || echo CONFLICT); problems after it: $after (says 'merge first': $([ "$first_after" -gt 0 ] && echo YES || echo no)); \`renumber clashes\` while alpha still carries the archived batch: $([ "$blocked" -gt 0 ] && echo "refused (also in worktree alpha)" || echo "not refused"); after \`worktree sync alpha\`: → ${to:-nothing renamed}; unsure: $(grep -c '"line":' "$dest/same-folder-two.json"); files of the archive changed: $archive_changed; dry run = real run: $([ "$same" = 0 ] && echo yes || echo NO); renumber-check: $([ "$checked" = 0 ] && echo "every check passed" || echo "FAILED — read the log"); problems after the cure: $cured; then $landed; names main holds in todos/ and in the archive: $(twice | grep . || echo none)" ;;
    same-folder-held)
      fresh same-folder-held beta; alpha_then_archive
      in_ alpha; x nd work start "$batch/01-open-thing" --agent claude-code/session-in-alpha
      in_ beta; todo 01-open-thing "The same brief, in a second clone."; rec 01-open-thing "Done in the second clone."; nd sync >> "$log" 2>&1; ci "beta: a batch of the same name with 01-open-thing"
      merge_main; after="$(problems)"
      cure() { nd renumber clashes --dry-run > "$dest/sfh.json" 2>&1; cat "$dest/sfh.json" >> "$log"; if grep -q '"to"' "$dest/sfh.json"; then echo "renamed (dry run)"; else echo "refused ($(grep -o 'in work there ([^)]*)\|is also in worktree [^ ]*/[a-z]* ' "$dest/sfh.json" | head -1 | sed 's|.*/||'))"; fi; }
      c0="$(cure)"
      ( cd "$root" && x nd worktree sync alpha ); s1=$?; c1="$(cd "$root-worktrees/beta" && cure)"
      left_in_alpha="$(cd "$root-worktrees/alpha" && find .novadev/todos/"$batch" -type f 2>/dev/null | sed 's|.novadev/todos/||' | tr '\n' ' ')"
      ( cd "$root" && x nd worktree remove alpha ); r1=$?; c2="$(cd "$root-worktrees/beta" && cure)"
      ( in_ alpha && x nd work stop "$batch/01-open-thing" ); w1=$?; c3="$(cd "$root-worktrees/beta" && cure)"
      echo "same-folder-held: alpha (stale) has $batch/01-open-thing in work; beta (its own 01-open-thing) after git merge main: problems $after; the cure: $c0; after \`novadev worktree sync alpha\` ($([ "$s1" = 0 ] && echo done || echo FAILED); left in alpha's todos/$batch: ${left_in_alpha:-nothing}): $c1; after \`novadev worktree remove alpha\` ($([ "$r1" = 0 ] && echo done || echo "refused: $(grep -A1 'worktree remove alpha' "$log" | tail -1 | cut -c1-160)")): $c2; after \`work stop\` in alpha ($([ "$w1" = 0 ] && echo released || echo FAILED)): $c3" ;;
    stale)
      fresh stale; wt stale; alpha_then_archive
      in_ stale; echo "stale: a worktree that only carries the archived batch (todos/$batch: $(ls ".novadev/todos/$batch" | tr '\n' ' ')): problems $(problems)" ;;
    stale-renumbered)
      fresh stale-renumbered; wt stale
      renumber_on_main() { x nd renumber todo "$batch/02-alpha-work"; nd sync >> "$log" 2>&1; ci "main: 02-alpha-work renumbered"; }
      alpha_then_archive renumber_on_main
      in_ stale; x git merge -q --no-edit alpha; ci "stale: alpha merged in (it carries 02-alpha-work under its old number)"
      own_todo 04-own-thing
      n="$(problems)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-300)"; seen="$(look todo "$batch/02-alpha-work")"; batch_said="$(said batch "$batch" --dry-run)"
      merge_main; merged=$?; after="$(problems)"; line2="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-200)"
      echo "stale-renumbered$(own_word 04-own-thing): main renumbered a todo, then archived the batch ($(ls "$root"/.novadev/archive/*/todos/"$batch" | tr '\n' ' ')); the worktree that carries it under the old number: problems $n${line:+ — \"$line…\"}; before it syncs: $seen; \`renumber batch $batch --dry-run\`: $batch_said; after git merge main ($([ "$merged" = 0 ] && echo clean || echo "CONFLICT — $(grep -m1 '^CONFLICT' "$log" | cut -c1-200)")): $after${line2:+ — \"$line2…\"}" ;;
    stale-removed)
      fresh stale-removed; wt stale
      remove_on_main() { git rm -r -q ".novadev/todos/$batch/02-alpha-work"; nd sync >> "$log" 2>&1; ci "main: 02-alpha-work taken out of the batch"; }
      alpha_then_archive remove_on_main
      in_ stale; x git merge -q --no-edit alpha; ci "stale: alpha merged in (it carries 02-alpha-work)"
      own_todo 04-own-thing
      n="$(problems)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-300)"; seen="$(look todo "$batch/02-alpha-work")"; batch_said="$(said batch "$batch" --dry-run)"
      merge_main; merged=$?; after="$(problems)"; line2="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-200)"
      echo "stale-removed$(own_word 04-own-thing): main took a todo out of the batch, then archived it ($(ls "$root"/.novadev/archive/*/todos/"$batch" | tr '\n' ' ')); the worktree that still carries that todo: problems $n${line:+ — \"$line…\"}; before it syncs: $seen; \`renumber batch $batch --dry-run\`: $batch_said; after git merge main ($([ "$merged" = 0 ] && echo clean || echo "CONFLICT — $(grep -m1 '^CONFLICT' "$log" | cut -c1-200)")): $after${line2:+ — \"$line2…\"} (todos/$batch here: $(ls ".novadev/todos/$batch" 2>/dev/null | tr '\n' ' '))" ;;
    renamed-on-main)
      fresh renamed-on-main; wt beta; alpha_then_archive
      in_ beta; todo 02-beta-work "The beta work."; rec 02-beta-work "See \`$batch/02-beta-work\`."; nd sync >> "$log" 2>&1; ci "beta: 02-beta-work added to $batch"
      cd "$root"; x git merge -q --no-edit beta; nd sync --after-merge >> "$log" 2>&1; ci "main: sync after the merge"
      wt late; wt obeys; in_ late; at_first="$(problems)"
      cd "$root"; nd renumber batch "$batch" > "$dest/renamed-on-main.json" 2>&1; cat "$dest/renamed-on-main.json" >> "$log"; to="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/renamed-on-main.json" | head -1)"
      nd sync >> "$log" 2>&1; ci "main: $batch in todos/ renamed to $to"
      in_ late; own_todo 03-late-own; n="$(problems)"; says="$(grep -m1 '^  ✗' "$dest/check.txt" | grep -o 'Renumber yours on this branch\|Merge the default branch in first' | head -1)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-300)"
      seen="$(look batch "$batch")"
      nd renumber clashes --dry-run > "$dest/renamed-on-main-late.json" 2>&1; cat "$dest/renamed-on-main-late.json" >> "$log"
      would="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/renamed-on-main-late.json" | head -1)"
      merge_main; merged=$?; after="$(problems)"; line2="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-200)"; late_todos="$(ls .novadev/todos | grep "^${batch%_*}" | while read b; do printf '%s: %s; ' "$b" "$(ls ".novadev/todos/$b" | grep '^[0-9]' | tr '\n' ' ')"; done)"
      # A second such worktree does what the line says: `novadev renumber clashes`, then the merge from main.
      in_ obeys; x nd renumber clashes; nd sync >> "$log" 2>&1; ci "obeys: renumbered, as the PROBLEM line said"
      obeyed="$(land obeys)"
      echo "renamed-on-main$(own_word 03-late-own): main renamed its batch in todos/ to $to; a worktree made before that (it carries todos/$batch: 02-beta-work): problems before main's cure: $at_first; after it: $n${says:+ — the line says \"$says\"}${line:+ — \"$line…\"}; before it syncs: $seen; \`renumber clashes --dry-run\` there would rename it to: ${would:-nothing} (main: $to); after git merge main instead ($([ "$merged" = 0 ] && echo clean || echo "CONFLICT — $(grep -m1 '^CONFLICT' "$log" | cut -c1-200)")): problems $after${line2:+ — \"$line2…\"} (todos of the day there: $late_todos). A second worktree that does what the line says (\`renumber clashes\`), then \`novadev worktree merge\`: $obeyed$(grep -q 'would conflict' "$log" && echo ' (it would conflict)'); the batches of today main holds in todos/: $(ls "$root/.novadev/todos" | grep "^${batch%_*}" | tr '\n' ' ')" ;;
    branch-archives)
      fresh branch-archives beta; alpha_then_archive
      in_ beta; todo 01-beta-work "The beta work."; rec 01-beta-work "See \`$batch/01-beta-work\`."; nd sync >> "$log" 2>&1; ci "beta: a batch of the same name, by hand"
      before="$(problems)"
      x nd archive "$batch"; archived=$?; nd sync >> "$log" 2>&1; ci "beta: its own $batch archived on the branch"
      after="$(problems)"
      landed="$(land beta)"
      echo "branch-archives: problems in beta: $before; \`novadev archive $batch\` on the branch: $([ "$archived" = 0 ] && echo done || echo refused); problems then: $after; \`novadev worktree merge\`: $landed; main's archive of $batch holds: $(ls "$root"/.novadev/archive/*/todos/"$batch" 2>/dev/null | tr '\n' ' ')" ;;
    file-in-shared)
      fresh file-in-shared; wt beta; alpha_then_archive
      in_ beta; echo "A note beta wrote into the shared todo." > ".novadev/todos/$batch/01-open-thing/notes.md"; todo 03-beta-more "More."; rec 03-beta-more ""; nd sync >> "$log" 2>&1; ci "beta: a file in the shared todo, and a todo of its own"
      before="$(problems)"; first="$(grep -c 'Merge the default branch in first' "$dest/check.txt")"
      x git merge --no-edit main; merged=$?
      conflict="$(git status --short | grep -c '^\(UU\|AA\|DU\|UD\|AU\|UA\|DD\) ')"
      line="$(grep -m1 '^  ✗' "$dest/check.txt")"; names_file="$(echo "$line" | grep -c "01-open-thing/notes.md")"
      echo "file-in-shared: problems $before (says 'merge first': $([ "$first" -gt 0 ] && echo yes || echo no); the line names the file: $([ "$names_file" -gt 0 ] && echo yes || echo NO)); git merge main: $([ "$merged" = 0 ] && echo clean || echo "CONFLICT ($conflict path(s)) — $(grep -m1 '^CONFLICT' "$log" | cut -c1-200)")$([ "$merged" = 0 ] && echo "; the note is now at: $(git ls-files | grep 'notes.md' | tr '\n' ' '); problems after it: $(nd sync --after-merge >> "$log" 2>&1; problems)")"
      if [ "$merged" != 0 ]; then
        # Follow the line: move the file into the same todo in the archive, then commit the merge.
        x git status --short
        arch="$(ls -d "$root"/.novadev/archive/*/todos/"$batch"/01-open-thing | sed "s|$root/||")"
        for f in $(git status --short | grep 'notes.md' | awk '{print $NF}'); do [ "$f" = "$arch/notes.md" ] || { mkdir -p "$arch"; x git mv -f "$f" "$arch/notes.md" || { x mv "$f" "$arch/notes.md"; x git rm -q --cached "$f"; }; }; done
        x git add -A; x git commit -q --no-edit; committed=$?
        nd sync --after-merge >> "$log" 2>&1; after="$(problems)"
        nd renumber clashes --by "$actor" > "$dest/file-in-shared.json" 2>&1; cat "$dest/file-in-shared.json" >> "$log"; to="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/file-in-shared.json" | head -1)"
        nd sync >> "$log" 2>&1; ci "beta: renumbered"; cured="$(problems)"
        landed="$(land beta)"
        main_check="$(cd "$root" && nd sync --check > /dev/null 2>&1; echo $?)"
        echo "file-in-shared, the line followed: the note moved to $(git ls-files | grep 'notes.md' | tr '\n' ' '); the merge committed: $([ "$committed" = 0 ] && echo yes || echo NO); problems then: $after; \`renumber clashes\` → ${to:-nothing}; problems after the cure: $cured; \`novadev worktree merge beta\`: $landed; on main: the note at $(cd "$root" && git ls-files | grep 'notes.md' | tr '\n' ' '), \`sync --check\` exit $main_check; names main holds in todos/ and in the archive: $(twice | grep . || echo none)"
      fi ;;
    *) echo "archived-batch-cases.sh: no case \"$name\" — the cases: $all" >&2; exit 2 ;;
  esac
done
