#!/bin/bash
# Fails when a plugin's Antigravity or Codex manifest differs from its Claude
# Code manifest in name, version or description, when Codex's marketplace
# lists other plugins than Claude Code's, or when a Codex manifest lacks its
# skills folder or what Codex's plugin list shows. Each host rejects fields it
# does not know, and the Claude Code manifest holds some, so the manifests stay
# separate files and this check keeps their shared fields equal. The plugins
# are the ones .claude-plugin/marketplace.json lists.
set -eu

cd "$(dirname "$0")/../.."
SHARED_FIELDS='{name, version, description}'
# Codex caps defaultPrompt at 3 entries of 512 characters, and OpenAI's plugin
# directory caps shortDescription at 30.
CODEX_LISTING='
  def text: type == "string" and length > 0;
  .name as $name
  | .skills == "./skills/"
    and (.interface
      | .displayName == $name
        and (.shortDescription | text and length <= 30)
        and (.category | text)
        and (.defaultPrompt
          | type == "array"
            and (length >= 1 and length <= 3)
            and all(.[]; text and length <= 512)))'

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
  codex="$plugin/.codex-plugin/plugin.json"
  if ! jq -e "$CODEX_LISTING" "$codex" >/dev/null; then
    echo "$codex: skills must be ./skills/, and interface needs displayName (the plugin's name), shortDescription (30 characters at most), category and 1 to 3 defaultPrompt entries"
    status=1
  fi
done
if ! jq -e '.interface.displayName | type == "string" and length > 0' .agents/plugins/marketplace.json >/dev/null; then
  echo ".agents/plugins/marketplace.json: no interface.displayName"
  status=1
fi
if ! diff -u --label .claude-plugin/marketplace.json --label .agents/plugins/marketplace.json \
  <(names .claude-plugin/marketplace.json) <(names .agents/plugins/marketplace.json); then
  status=1
fi
exit $status
