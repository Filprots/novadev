#!/usr/bin/env bash
# The clash two CLONES would make, built in a throw-away copy (tests/tools/copy-project.sh) — novadev itself
# no longer makes it, so the second owner is made BY HAND:
#
#   tests/tools/make-clash.sh <copy> [<actor>] [--new-batch] [--todo-only] [--shared-batch] [--archived] [--same-folder]
#
#   - `novadev worktree create alpha` and `beta`, both from main;
#   - alpha: `features --new alpha-thing` (filled and recorded), a filed todo `alpha-work` with a record that
#     names the feature; committed, merged into main (`git merge`, then `novadev sync --after-merge`);
#   - beta, which has NOT merged main: a feature folder with the SAME id and the slug `beta-thing` (alpha's,
#     copied and edited), a todo `beta-work` with the SAME number in a batch of the SAME name, its record and
#     its gate, and a test task for the feature (`novadev totest --new`); committed.
#
#   --new-batch   alpha files its todo into a FRESH batch (`file-todo --new-batch`). Without it `file-todo`
#                 reuses an open batch of today that nobody started, when the copy has one: the two todos
#                 are then in a batch BOTH sides already share (novadev says a todo number is held twice);
#                 with it beta's batch only shares the NAME (novadev says there is another batch of this name).
#   --todo-only   no feature, no test task: two recorded todos with one number (`**Feature:** none`). With
#                 --new-batch the batch holds nothing else, so after a merge it is COMPLETE — the case in
#                 which round rev 1 saw no line at all about the number.
#   --shared-batch  (round rev 3) main first gets an OPEN batch of today — one filed todo `open-thing`,
#                 committed before the worktrees are made — so alpha's `file-todo` reuses it and the clash is
#                 a TODO NUMBER in a batch both sides share, on any tree. Without it the kind of the clash
#                 depends on the copy: a batch NAME when no open batch of today exists (alpha's is fresh).
#   --archived    (round rev 3) after alpha is merged, main records what is still open in that batch and
#                 archives it (`novadev archive <batch>`), committed: the OTHER OWNER of the number is then
#                 in the ARCHIVE of the default branch — the case in which round rev 3 saw
#                 `novadev worktree merge` and the merge queue land the clash.
#   --same-folder (round rev 5) beta's todo gets alpha's FOLDER NAME (`<NN>-alpha-work`), with its own prompt
#                 and record — two clones that filed one brief — and beta adds a spark that names the full ref
#                 `<batch>/<NN>-alpha-work` outside both batches (it may mean either todo). With --new-batch
#                 --todo-only --archived it is the shape of round rev 4's finding 2026-12-02_5/01.
#
# It prints the id, the batch and the two worktree folders. The CLI is this checkout's bin/novadev.ts.
set -euo pipefail

cli="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/bin/novadev.ts"
copy="$(cd "${1:?usage: make-clash.sh <copy> [<actor>] [--new-batch] [--todo-only] [--shared-batch] [--archived] [--same-folder]}" && pwd)"
shift
actor="${ACTOR:-claude-code/claude-fable-5-2-tester}"  # or the first plain argument, or ACTOR=<actor> in the environment
new_batch=""
todo_only=0
shared_batch=0
archived=0
slug="beta-work"
for arg in "$@"; do
  case "$arg" in
    --new-batch) new_batch="--new-batch" ;;
    --todo-only) todo_only=1 ;;
    --shared-batch) shared_batch=1 ;;
    --archived) archived=1 ;;
    --same-folder) slug="alpha-work" ;;
    --*) echo "make-clash.sh: unknown option $arg" >&2; exit 2 ;;
    *) actor="$arg" ;;
  esac
done
nd() { bun "$cli" "$@"; }
tmp="$(mktemp -d)"

cd "$copy"
record() { printf '# ai_completed — %s\n\n**Date:** %s\n**Feature:** none — a fixture\n\n## What I did\nA fixture.\n\n## Placement\nnothing new placed\n' "$(basename "$1" | sed 's/^[0-9]*-//')" "$(date +%F)" > "$1/ai_completed.md"; }
if [ "$shared_batch" = 1 ]; then
  if [ -n "$new_batch" ]; then echo "make-clash.sh: --shared-batch and --new-batch contradict each other" >&2; exit 2; fi
  echo '{ "parts": [ { "slug": "open-thing", "title": "An open thing", "request": "An open todo of today (clash fixture): alpha files into its batch." } ] }' > "$tmp/open-todo.json"
  nd file-todo file "$tmp/open-todo.json" --new-batch >/dev/null
  git add -A && git commit -q -m "main: an open todo of today (clash fixture)"
fi
nd worktree create alpha >/dev/null
nd worktree create beta >/dev/null
alpha="$copy-worktrees/alpha"
beta="$copy-worktrees/beta"

# --- alpha: the first owner, made by novadev
cd "$alpha"
id="none"
feature_line="none — a fixture"
if [ "$todo_only" = 0 ]; then
  folder="$(nd features --new alpha-thing | sed -n 's|^created .novadev/knowledge/features/\(FEAT-[0-9]*-alpha-thing\)/feature.md$|\1|p')"
  id="${folder%-alpha-thing}"
  feature_line="$id"
  page=".novadev/knowledge/features/$folder/feature.md"
  sed -i -e 's|^description: .*|description: "What the alpha thing does, for the clash fixture."|' -e 's|^area: .*|area: work|' \
    -e 's|^<the user-visible behaviour.*|The alpha thing.|' -e 's|^<design, key modules.*|Nothing: a fixture.|' -e 's|^<what is undecided.*|None.|' "$page"
  echo "{ \"events\": [ { \"path\": \"features/$folder/feature.md\", \"event\": \"create\", \"by\": \"$actor\", \"note\": \"The alpha thing: the first owner of $id in the clash fixture.\" } ] }" > "$tmp/alpha-log.json"
  nd knowledge log "$tmp/alpha-log.json" >/dev/null
fi
echo '{ "parts": [ { "slug": "alpha-work", "title": "The work on the alpha thing", "request": "Build the alpha thing (clash fixture)." } ] }' > "$tmp/alpha-todo.json"
ref="$(nd file-todo file "$tmp/alpha-todo.json" $new_batch | sed -n 's|.*"ref": "\(.*\)".*|\1|p')"
batch="${ref%%/*}"
number="${ref#*/}"; number="${number%%-*}"
printf '# ai_completed — alpha-work\n\n**Date:** %s\n**Feature:** %s\n\n## What I did\nThe alpha thing (%s), for the clash fixture.\n\n## Placement\nnothing new placed\n' "$(date +%F)" "$feature_line" "$id" > ".novadev/todos/$ref/ai_completed.md"
nd sync >/dev/null
git add -A && git commit -q -m "alpha: $id-alpha-thing and $ref"
cd "$copy"
git merge -q --no-edit alpha
nd sync --after-merge >/dev/null
if [ "$archived" = 1 ]; then
  # The other owner goes into the archive of the default branch: record what is still open there, then archive.
  for dir in ".novadev/todos/$batch"/[0-9]*-*/; do [ -e "${dir}ai_completed.md" ] || record "${dir%/}"; done
  nd sync >/dev/null || true
  nd archive "$batch" >/dev/null
  nd sync >/dev/null || true
  git add -A && git commit -q -m "main: $batch finished and archived (clash fixture)"
fi

# --- beta: the second owner of the same numbers, made by hand, before main is merged
cd "$beta"
if [ "$todo_only" = 0 ]; then
  mine=".novadev/knowledge/features/$id-beta-thing"
  mkdir -p "$mine"
  sed -e 's/alpha/beta/g' -e 's/Alpha/Beta/g' -e '/^generated: /d' -e '/^stale_after: /d' "$alpha/$page" > "$mine/feature.md"
  echo "{ \"events\": [ { \"path\": \"features/$id-beta-thing/feature.md\", \"event\": \"create\", \"by\": \"$actor\", \"note\": \"The beta thing: made by hand with the id $id, as a second clone would.\" } ] }" > "$tmp/beta-log.json"
  nd knowledge log "$tmp/beta-log.json" >/dev/null
fi
todo=".novadev/todos/$batch/$number-$slug"
mkdir -p "$todo"
printf '# prompt — %s\n\n## The work on the beta thing\n\nBuild the beta thing (clash fixture). It is %s here.\n' "$slug" "$id" > "$todo/prompt.md"
printf '# ai_completed — %s\n\n**Date:** %s\n**Feature:** %s\n\n## What I did\nThe beta thing (%s), for the clash fixture. See `%s/%s` and `%s/%s-%s`.\n\n## Placement\nnothing new placed\n' "$slug" "$(date +%F)" "$feature_line" "$id" "$batch" "$number" "$batch" "$number" "$slug" > "$todo/ai_completed.md"
if [ "$slug" = alpha-work ]; then
  mkdir -p .novadev/sparks
  printf '# A spark of beta (clash fixture)\n\nOutside both batches: the full ref %s/%s-alpha-work, which may mean the archived todo or beta'"'"'s.\n' "$batch" "$number" > .novadev/sparks/beta-same-folder.md
fi
if [ "$todo_only" = 0 ]; then
  nd totest --new "$id" --todos "$batch/$number-$slug" --scope "the beta thing" >/dev/null
  printf '# ai_needstest — %s\n\n**Date:** %s\n**Test:** %s-beta-thing\n**Feature:** %s\n**Built by:** %s\n\n## Why a tester is needed\nA fixture.\n' "$slug" "$(date +%F)" "$id" "$id" "$actor" > "$todo/ai_needstest.md"
fi
nd sync >/dev/null || true
git add -A && git commit -q -m "beta: $id-beta-thing and $batch/$number-$slug, by hand"
rm -rf "$tmp"
echo "clash: id=$id batch=$batch number=$number alpha=$alpha beta=$beta$([ "$archived" = 1 ] && echo " (the batch is archived on main)")$([ "$slug" = alpha-work ] && echo " (beta's todo has alpha's folder name: $number-alpha-work)")"
