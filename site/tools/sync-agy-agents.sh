#!/bin/bash
# Generates or checks Antigravity agent copies from Claude Code's agent sources.
# The frontmatter `tools:` line is swapped and `omitClaudeMd:`, a key only Claude Code
# reads, is dropped; any other difference fails `--check`.
set -eu

cd "$(dirname "$0")/../.."

SRC="hope/claude/agents/fresh-reader.md"
DST="hope/agents/fresh-reader.md"

generate() {
  sed -e 's/^tools: Read, Grep, Glob$/tools: [read_file, grep_search, find_by_name]/' \
    -e '/^omitClaudeMd:/d' "$SRC"
}

if [ "${1:-}" = "--check" ]; then
  diff -u --label "$DST (expected)" --label "$DST (actual)" <(generate) "$DST"
else
  mkdir -p "$(dirname "$DST")"
  generate > "$DST"
fi
