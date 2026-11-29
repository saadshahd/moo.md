#!/bin/bash
# due.test.sh — when the dream button shows, and its label, on a sample memory folder.
set -uo pipefail

here=$(cd "$(dirname "$0")" && pwd)
root=$(mktemp -d "${TMPDIR:-/tmp}/due.XXXXXX")
trap 'rm -rf "$root"' EXIT
mem=$root/mem repo=$root/repo
mkdir -p "$mem" "$repo"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t

index() { # <lines> <chars per line> — a MEMORY.md of that size
  : > "$mem/MEMORY.md"
  for _ in $(seq "$1"); do printf '%*s\n' "$(($2 - 1))" '' | tr ' ' x >> "$mem/MEMORY.md"; done
}
dreamed() { git -C "$mem" add -A && git -C "$mem" commit -qm "dream: checked" --allow-empty && sleep 1; }
for n in 1 2 3; do echo "note $n" > "$mem/n$n.md"; done
index 10 20
git -C "$repo" init -q
git -C "$mem" init -q

fails=0
check() { # <name> <want> <notes> <percent>
  local name=$1 want=$2
  got=$("$here/due.sh" "$mem" "$repo" "$3" "$4" 2>&1) || got="exit $?: $got"
  if [ "$got" = "$want" ]; then echo "ok   $name"; else echo "FAIL $name: got '$got', want '$want'"; fails=$((fails + 1)); fi
}

check "never dreamed, at the threshold: every note"   "dream 3 notes" 3 90
check "never dreamed, under the threshold"            ""              4 90
dreamed
check "nothing moved since the last dream"            ""              1 90
echo "note 4" > "$mem/n4.md"
check "one new note"                                  "dream 1 note"  1 90
index 181 20
check "index past its lines, one note moved"          "dream 1 note, index 90% full" 15 89
check "index at its percent is not past it"           ""              15 90
index 10 2300
check "index past its characters, one note moved"     "dream 1 note, index 92% full" 15 90
dreamed
check "index past its percent, nothing moved"         ""              15 90
rm "$mem/MEMORY.md"
check "no index: no dream"                            ""              1 90
check "a threshold that is not a whole number fails loud" \
  "exit 2: due.sh: <notes> and <percent> are whole numbers, got '1.5' and '90'" 1.5 90

[ "$fails" -eq 0 ] && echo "all passed" || { echo "$fails failed"; exit 1; }
