#!/bin/bash
# Fails when a plugin's Antigravity manifest differs from its Claude Code
# manifest in name, version or description. Antigravity rejects fields it does
# not know, and the Claude Code manifest holds some, so the two stay separate
# files and this check keeps their shared fields equal. The plugins are the
# ones .claude-plugin/marketplace.json lists.
set -eu

cd "$(dirname "$0")/../.."
SHARED_FIELDS='{name, version, description}'

shared() {
  jq -S "$SHARED_FIELDS" "$1"
}

status=0
for plugin in $(jq -r '.plugins[].name' .claude-plugin/marketplace.json); do
  claude="$plugin/.claude-plugin/plugin.json"
  antigravity="$plugin/.antigravity-plugin/plugin.json"
  if ! diff -u --label "$claude" --label "$antigravity" <(shared "$claude") <(shared "$antigravity"); then
    status=1
  fi
done
exit $status
