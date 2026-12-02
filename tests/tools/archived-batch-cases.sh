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
#                    line says "merge the default branch in first" — does that merge go through?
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
all="two-todos same-folder same-folder-cure stale stale-renumbered stale-removed renamed-on-main branch-archives file-in-shared"
cases="${*:-$all}"
actor="claude-code/claude-fable-5-2-tester"
nd() { bun "$cli" "$@"; }
# x <words…> : run in the log, with the command and its exit code
x() { echo "\$ $*" >> "$log"; "$@" >> "$log" 2>&1; local c=$?; echo "[exit $c]" >> "$log"; return $c; }
note() { echo "--- $*" >> "$log"; }
ci() { git add -A && git commit -q -m "$1" >/dev/null 2>&1; }
todo() { mkdir -p ".novadev/todos/$batch/$1" && printf '# prompt — %s\n\n## A thing\n\n%s\n' "${1#*-}" "${2:-By hand.}" > ".novadev/todos/$batch/$1/prompt.md"; }
rec() { printf '# ai_completed — %s\n\n**Date:** %s\n**Feature:** none — a fixture\n\n## What I did\nA fixture. %s\n\n## Placement\nnothing new placed\n' "${1#*-}" "$(date +%F)" "${2:-}" > ".novadev/todos/$batch/$1/ai_completed.md"; }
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
    stale)
      fresh stale; wt stale; alpha_then_archive
      in_ stale; echo "stale: a worktree that only carries the archived batch (todos/$batch: $(ls ".novadev/todos/$batch" | tr '\n' ' ')): problems $(problems)" ;;
    stale-renumbered)
      fresh stale-renumbered; wt stale
      renumber_on_main() { x nd renumber todo "$batch/02-alpha-work"; nd sync >> "$log" 2>&1; ci "main: 02-alpha-work renumbered"; }
      alpha_then_archive renumber_on_main
      in_ stale; x git merge -q --no-edit alpha; ci "stale: alpha merged in (it carries 02-alpha-work under its old number)"
      n="$(problems)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-230)"
      merge_main; merged=$?; after="$(problems)"
      echo "stale-renumbered: main renumbered a todo, then archived the batch ($(ls "$root"/.novadev/archive/*/todos/"$batch" | tr '\n' ' ')); a worktree that carries it under the old number and added nothing: problems $n${line:+ — \"$line…\"}; after git merge main ($([ "$merged" = 0 ] && echo clean || echo CONFLICT)): $after" ;;
    stale-removed)
      fresh stale-removed; wt stale
      remove_on_main() { git rm -r -q ".novadev/todos/$batch/02-alpha-work"; nd sync >> "$log" 2>&1; ci "main: 02-alpha-work taken out of the batch"; }
      alpha_then_archive remove_on_main
      in_ stale; x git merge -q --no-edit alpha; ci "stale: alpha merged in (it carries 02-alpha-work)"
      n="$(problems)"; line="$(grep -m1 '^  ✗' "$dest/check.txt" | cut -c1-230)"
      merge_main; merged=$?; after="$(problems)"
      echo "stale-removed: main took a todo out of the batch, then archived it ($(ls "$root"/.novadev/archive/*/todos/"$batch" | tr '\n' ' ')); a worktree that still carries that todo and added nothing: problems $n${line:+ — \"$line…\"}; after git merge main ($([ "$merged" = 0 ] && echo clean || echo CONFLICT)): $after (todos/$batch here: $(ls ".novadev/todos/$batch" 2>/dev/null | tr '\n' ' '))" ;;
    renamed-on-main)
      fresh renamed-on-main; wt beta; alpha_then_archive
      in_ beta; todo 02-beta-work "The beta work."; rec 02-beta-work "See \`$batch/02-beta-work\`."; nd sync >> "$log" 2>&1; ci "beta: 02-beta-work added to $batch"
      cd "$root"; x git merge -q --no-edit beta; nd sync --after-merge >> "$log" 2>&1; ci "main: sync after the merge"
      wt late; wt obeys; in_ late; at_first="$(problems)"
      cd "$root"; nd renumber batch "$batch" > "$dest/renamed-on-main.json" 2>&1; cat "$dest/renamed-on-main.json" >> "$log"; to="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/renamed-on-main.json" | head -1)"
      nd sync >> "$log" 2>&1; ci "main: $batch in todos/ renamed to $to"
      in_ late; n="$(problems)"; says="$(grep -m1 '^  ✗' "$dest/check.txt" | grep -o 'Renumber yours on this branch\|Merge the default branch in first' | head -1)"
      nd renumber clashes --dry-run > "$dest/renamed-on-main-late.json" 2>&1; cat "$dest/renamed-on-main-late.json" >> "$log"
      would="$(sed -n 's|.*"to": "\(.*\)".*|\1|p' "$dest/renamed-on-main-late.json" | head -1)"
      merge_main; merged=$?; after="$(problems)"
      # A second such worktree does what the line says: `novadev renumber clashes`, then the merge from main.
      in_ obeys; x nd renumber clashes; nd sync >> "$log" 2>&1; ci "obeys: renumbered, as the PROBLEM line said"
      obeyed="$(land obeys)"
      echo "renamed-on-main: main renamed its batch in todos/ to $to; a worktree made before that, which added nothing (it carries todos/$batch: 02-beta-work): problems before main's cure: $at_first; after it: $n${says:+ — the line says \"$says\"}; \`renumber clashes --dry-run\` there would rename it to: ${would:-nothing} (main: $to); after git merge main instead ($([ "$merged" = 0 ] && echo clean || echo CONFLICT)): problems $after. A second worktree that does what the line says (\`renumber clashes\`), then \`novadev worktree merge\`: $obeyed$(grep -q 'would conflict' "$log" && echo ' (it would conflict)'); the batches of today main holds in todos/: $(ls "$root/.novadev/todos" | grep "^${batch%_*}" | tr '\n' ' ')" ;;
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
      echo "file-in-shared: problems $before (says 'merge first': $([ "$first" -gt 0 ] && echo yes || echo no)); git merge main: $([ "$merged" = 0 ] && echo clean || echo "CONFLICT ($conflict path(s)) — $(grep -m1 CONFLICT "$log" | cut -c1-200)")$([ "$merged" = 0 ] && echo "; the note is now at: $(git ls-files | grep 'notes.md' | tr '\n' ' '); problems after it: $(nd sync --after-merge >> "$log" 2>&1; problems)")" ;;
    *) echo "archived-batch-cases.sh: no case \"$name\" — the cases: $all" >&2; exit 2 ;;
  esac
done
