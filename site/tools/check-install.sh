#!/bin/sh
# Clean-room check of the install page's one line.
#
# Reads the line from src/install.ts, where every page that shows it takes it
# from, waits until the origin serves this checkout's public/install.sh, so a
# push is checked after its own deploy, runs the line twice in an empty home
# that holds Claude Code and one other agent, and passes only when the plugins
# are enabled, auto-update is on for the marketplace, the output style is set,
# every plugin skill has its file copy for other agents, and Claude's own
# skills folder stays absent. When agy is installed, it also passes only when
# agy has each plugin and its skills.json hides each plugin skill's file copy. The second run is the "run it again to update"
# the page promises. It starts without the marketplace's settings entry, which
# plugin install does not write back, so the entry rebuilt from
# known_marketplaces.json is checked.
#
# Usage: check-install.sh [origin]
# An origin, such as http://localhost:4321, replaces the page's origin so the
# line runs against a local build before it is deployed.
set -eu

SOURCE="$(dirname "$0")/../src/install.ts"
CHECKOUT_SCRIPT="$(dirname "$0")/../public/install.sh"
DEPLOY_POLL_SECONDS=15
DEPLOY_TIMEOUT_SECONDS=600
MARKETPLACE_NAME="moo.md"
PLUGINS="hope hold hunch"
OUTPUT_STYLE="hold:Plain"
OTHER_AGENT_HOME=".codex"

fail() {
  printf 'install check failed: %s\n' "$*" >&2
  exit 1
}

page_line() {
  sed -n 's/.*"\(curl [^"]*install\.sh | sh\)".*/\1/p' "$SOURCE"
}

in_room() {
  env -i HOME="$room" PATH="$PATH" "$@"
}

drop_marketplace_entry() {
  settings="$room/.claude/settings.json"
  jq --arg name "$MARKETPLACE_NAME" 'del(.extraKnownMarketplaces[$name])' "$settings" >"$settings.tmp"
  mv "$settings.tmp" "$settings"
}

installed_plugins() {
  in_room claude plugin list --json
}

script_url() {
  printf '%s\n' "$1" | sed -n 's|.* \(https\{0,1\}://[^ ]*install\.sh\) .*|\1|p'
}

origin_serves_checkout_script() {
  curl -fsL "$1" | cmp -s - "$CHECKOUT_SCRIPT"
}

wait_for_deploy() {
  waited=0
  until origin_serves_checkout_script "$1"; do
    [ "$waited" -lt "$DEPLOY_TIMEOUT_SECONDS" ] ||
      fail "$1 still does not match $CHECKOUT_SCRIPT after ${DEPLOY_TIMEOUT_SECONDS}s: the deployed script does not match this commit"
    printf 'install check: waiting for %s to serve this commit (%ss)\n' "$1" "$waited"
    sleep "$DEPLOY_POLL_SECONDS"
    waited=$((waited + DEPLOY_POLL_SECONDS))
  done
}

line=$(page_line)
[ "$(printf '%s\n' "$line" | grep -c .)" -eq 1 ] || fail "expected one install line in $SOURCE, found: $line"
if [ $# -gt 0 ]; then
  line=$(printf '%s\n' "$line" | sed "s|https://[^/]*|$1|")
fi

url=$(script_url "$line")
[ -n "$url" ] || fail "no install.sh url in the install line: $line"
wait_for_deploy "$url"

room=$(mktemp -d)
trap 'rm -rf "$room"' EXIT
mkdir -p "$room/$OTHER_AGENT_HOME"

for run in first again; do
  printf 'install check, %s run: %s\n' "$run" "$line"
  in_room sh -c "$line" || fail "the $run run exited with an error"
  [ "$run" = again ] || drop_marketplace_entry
done

plugins=$(installed_plugins)
for plugin in $PLUGINS; do
  id="$plugin@$MARKETPLACE_NAME"
  printf '%s\n' "$plugins" | jq -e --arg id "$id" 'any(.[]; .id == $id and .enabled)' >/dev/null ||
    fail "$id is not enabled"
  install_path=$(printf '%s\n' "$plugins" | jq -r --arg id "$id" '.[] | select(.id == $id) | .installPath')
  for skill in "$install_path"/skills/*/SKILL.md; do
    copy="$room/.agents/skills/$(basename "$(dirname "$skill")")/SKILL.md"
    [ -f "$copy" ] || fail "no file copy of $id skill at $copy"
  done
done

jq -e --arg style "$OUTPUT_STYLE" '.outputStyle == $style' "$room/.claude/settings.json" >/dev/null ||
  fail "outputStyle is not $OUTPUT_STYLE"

jq -e --arg name "$MARKETPLACE_NAME" '.extraKnownMarketplaces[$name] | .autoUpdate == true and .source != null' "$room/.claude/settings.json" >/dev/null ||
  fail "auto-update is not on for $MARKETPLACE_NAME, or its settings entry has no source"

[ ! -e "$room/.claude/skills" ] || fail "skill files landed in Claude's folder: $room/.claude/skills"

if command -v agy >/dev/null 2>&1; then
  agy_plugins=$(in_room agy plugin list)
  for plugin in $PLUGINS; do
    printf '%s\n' "$agy_plugins" | grep -q "^- $plugin (enabled" || fail "agy has no enabled $plugin"
    for skill in "$room/.gemini/config/plugins/$plugin"/skills/*/; do
      jq -e --arg name "$(basename "$skill")" '.exclude | index($name) != null' "$room/.gemini/config/skills.json" >/dev/null ||
        fail "agy's skills.json does not hide the file copy of $plugin skill $(basename "$skill")"
    done
  done
fi

printf 'install check passed: %s enabled, auto-update on, style %s, skill files in .agents only\n' "$PLUGINS" "$OUTPUT_STYLE"
