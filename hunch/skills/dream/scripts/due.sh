#!/bin/bash
# due.sh <memory-dir> <repo> <notes> <percent> — whether a dream is due, by the files alone: prints
# the label of the button that starts one, or nothing when none is due.
# Due when <notes> or more notes are new or name a changed file since the last dream (select.sh),
# or when MEMORY.md has passed <percent>% of what Claude Code loads of it and one note moved: a dream
# with no note to check would leave the index as it is.
set -euo pipefail
[ $# -eq 4 ] || { echo "usage: due.sh <memory-dir> <repo> <notes> <percent>" >&2; exit 2; }
mem=$1 repo=$2 notes=$3 percent=$4
for n in "$notes" "$percent"; do
  case $n in ('' | *[!0-9]*)
    echo "due.sh: <notes> and <percent> are whole numbers, got '$notes' and '$percent'" >&2; exit 2 ;;
  esac
done
here=$(cd "$(dirname "$0")" && pwd)
# What Claude Code loads of MEMORY.md.
lines_loaded=200 chars_loaded=25000

[ -f "$mem/MEMORY.md" ] || exit 0
selected=$("$here/select.sh" "$mem" "$repo")
moved=$(printf '%s' "$selected" | grep -c . || true)
lines=$(wc -l < "$mem/MEMORY.md") chars=$(wc -m < "$mem/MEMORY.md")
full=$(( lines * 100 / lines_loaded )) by_chars=$(( chars * 100 / chars_loaded ))
[ "$by_chars" -gt "$full" ] && full=$by_chars

[ "$moved" -eq 1 ] && label="dream 1 note" || label="dream $moved notes"
if [ "$full" -gt "$percent" ] && [ "$moved" -gt 0 ]; then echo "$label, index $full% full"
elif [ "$moved" -ge "$notes" ]; then echo "$label"
fi
