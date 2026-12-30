#!/bin/sh
# Writes the zip that OpenAI's plugin directory takes, one per plugin, to
# dist/codex/<plugin>.zip. The directory refuses a plugin with hooks, and Codex
# loads hooks/hooks.json even when the manifest names none, so the zip holds
# only the skills, the license, the icon and a manifest without hooks. The
# manifest's store fields come from the plugin's Claude Code manifest.
#
# Usage: codex-store-zip.sh [plugin...]   (default: the plugins with hooks)
# Reads the last commit, never the working tree. Needs jq and git 2.41+.
set -eu

cd "$(dirname "$0")/../.."
OUT=dist/codex
STORE_MANIFEST='
  .[0] as $codex | .[1] as $claude
  | $codex
  | del(.hooks)
  | .author = $claude.author
  | .license = "MIT"
  | .interface += {
      longDescription: .description,
      developerName: $claude.author.name,
      capabilities: [],
      logo: "./assets/icon.png",
      composerIcon: "./assets/icon.png"
    }'

committed() {
  git show "HEAD:$1"
}

store_zip() {
  committed "$1/.codex-plugin/plugin.json" >"$staging/codex.json"
  committed "$1/.claude-plugin/plugin.json" >"$staging/claude.json"
  committed "$1/.claude-plugin/icon.png" >"$staging/icon.png"
  jq -s "$STORE_MANIFEST" "$staging/codex.json" "$staging/claude.json" >"$staging/plugin.json"
  git archive --format=zip --output="$OUT/$1.zip" --mtime="$(git log -1 --format=%cI)" \
    --prefix=.codex-plugin/ --add-file="$staging/plugin.json" \
    --prefix=assets/ --add-file="$staging/icon.png" \
    --prefix= "HEAD:$1" skills LICENSE
  printf '%s\n' "$OUT/$1.zip"
}

staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT
mkdir -p "$OUT"
[ $# -gt 0 ] || set -- hope hold hunch
for plugin; do
  store_zip "$plugin"
done
