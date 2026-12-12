#!/bin/bash
# Generates or checks Codex agent copies from Claude Code's agent sources. Codex
# reads agents as TOML from ~/.codex/agents, and a plugin cannot ship one, so the
# installer copies this file there. Read-only tools become a read-only sandbox.
set -eu

cd "$(dirname "$0")/../.."

SRC="hope/claude/agents/fresh-reader.md"
DST="hope/codex/agents/fresh-reader.toml"

field() {
  sed -n "s/^$1: //p" "$SRC" | head -1
}

generate() {
  printf 'name = "%s"\n' "$(field name)"
  printf 'description = "%s"\n' "$(field description)"
  printf 'sandbox_mode = "read-only"\n'
  printf "developer_instructions = '''\n"
  awk 'seen >= 2 { print } /^---$/ { seen++ }' "$SRC" | sed '1{/^$/d;}'
  printf "'''\n"
}

if [ "${1:-}" = "--check" ]; then
  diff -u --label "$DST (expected)" --label "$DST (actual)" <(generate) "$DST"
else
  mkdir -p "$(dirname "$DST")"
  generate > "$DST"
fi
