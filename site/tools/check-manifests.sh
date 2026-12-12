#!/bin/bash
# Fails when a plugin's Antigravity or Codex manifest differs from its Claude
# Code manifest in name, version or description, or when Codex's marketplace
# lists other plugins than Claude Code's. Each host rejects fields it does not
# know, and the Claude Code manifest holds some, so the manifests stay separate
# files and this check keeps their shared fields equal. The plugins are the
# ones .claude-plugin/marketplace.json lists.
set -eu

cd "$(dirname "$0")/../.."
SHARED_FIELDS='{name, version, description}'

shared() {
  jq -S "$SHARED_FIELDS" "$1"
}

names() {
  jq -r '.plugins[].name' "$1" | sort
}

status=0
for plugin in $(jq -r '.plugins[].name' .claude-plugin/marketplace.json); do
  claude="$plugin/.claude-plugin/plugin.json"
  for host in "$plugin/.antigravity-plugin/plugin.json" "$plugin/.codex-plugin/plugin.json"; do
    if ! diff -u --label "$claude" --label "$host" <(shared "$claude") <(shared "$host"); then
      status=1
    fi
  done
done
if ! diff -u --label .claude-plugin/marketplace.json --label .agents/plugins/marketplace.json \
  <(names .claude-plugin/marketplace.json) <(names .agents/plugins/marketplace.json); then
  status=1
fi
exit $status
