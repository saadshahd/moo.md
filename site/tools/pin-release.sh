#!/bin/sh
# Writes the release pins into site/public/install.sh, or with --check fails
# when they differ from the published releases. A pin is one line per plugin:
# name, version, sha256 of its release archive, and the last commit that
# touched its folder. MARKETPLACE_REF is the newest of those commits: the
# tree there holds every plugin folder as pinned, so it names the same
# release for the hosts that install from a git ref.
#
# A version with a tag keeps the tag's commit, so an edit to a plugin folder
# that does not bump its version never moves a published release's pin.
# release.yml runs this on main after a plugin version bump, publishes each
# version without a release, and commits the pins in their own commit. Until
# then --check holds a plugin whose new version has no tag to its newest tag.
#
# Usage: pin-release.sh [--check | --list]
#   --list   print the pin lines alone
set -eu

cd "$(dirname "$0")/../.."
INSTALLER=site/public/install.sh

sha256_of_stdin() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum; else shasum -a 256; fi | cut -d' ' -f1
}

tree_version() {
  jq -r .version "$1/.claude-plugin/plugin.json"
}

release_commit() {
  git rev-parse -q --verify "refs/tags/$1@$2^{commit}"
}

# The tree's version once it has a tag, else the newest tag's; empty with no tag.
released_version() {
  version=$(tree_version "$1")
  if release_commit "$1" "$version" >/dev/null; then
    printf '%s\n' "$version"
  else
    git tag --list "$1@*" --sort=-v:refname | head -n 1 | cut -d@ -f2
  fi
}

# plugin_pin <plugin> <version>
plugin_pin() {
  if [ -n "$(git status --porcelain -- "$1")" ]; then
    printf '%s has changes that are not committed\n' "$1" >&2
    exit 1
  fi
  commit=$(release_commit "$1" "$2" || git log -1 --format=%H -- "$1")
  digest=$(sh site/tools/plugin-archive.sh "$1" "$commit" | sha256_of_stdin)
  printf '%s %s %s %s\n' "$1" "$2" "$digest" "$commit"
}

# pin_lines <tree_version | released_version>
pin_lines() {
  for plugin in $(jq -r '.plugins[].name' .claude-plugin/marketplace.json); do
    version=$("$1" "$plugin")
    [ -z "$version" ] || plugin_pin "$plugin" "$version"
  done
}

pins_block() {
  lines=$(pin_lines "$1")
  newest=$(printf '%s\n' "$lines" | cut -d' ' -f4 | xargs git rev-list --no-walk=sorted | head -n 1)
  printf '# pins begin\nPINS="%s"\nMARKETPLACE_REF="%s"\n# pins end\n' "$lines" "$newest"
}

installed_block() {
  sed -n '/^# pins begin$/,/^# pins end$/p' "$INSTALLER"
}

case "${1:-}" in
  --list) pin_lines tree_version ;;
  --check)
    expected=$(pins_block released_version)
    [ "$(installed_block)" = "$expected" ] || {
      printf 'pins in %s do not match the releases. Expected:\n%s\n' "$INSTALLER" "$expected" >&2
      exit 1
    }
    ;;
  *)
    block=$(pins_block tree_version)
    block="$block" awk '
      /^# pins begin$/ { print ENVIRON["block"]; skipping = 1; next }
      /^# pins end$/ { skipping = 0; next }
      !skipping
    ' "$INSTALLER" >"$INSTALLER.tmp"
    mv "$INSTALLER.tmp" "$INSTALLER"
    ;;
esac
