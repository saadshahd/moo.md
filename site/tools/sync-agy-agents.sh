#!/bin/bash
# Generates or checks Antigravity agent copies from Claude Code's agent sources.
# Only the frontmatter `tools:` line is swapped; any other difference fails `--check`.
set -eu

cd "$(dirname "$0")/../.."

SRC="hope/claude/agents/fresh-reader.md"
DST="hope/agents-agy/fresh-reader.md"

generate() {
  sed 's/^tools: Read, Grep, Glob$/tools: [read_file, grep_search, find_by_name]/' "$SRC"
}

if [ "${1:-}" = "--check" ]; then
  diff -u --label "$DST (expected)" --label "$DST (actual)" <(generate) "$DST"
else
  mkdir -p "$(dirname "$DST")"
  generate > "$DST"
fi
