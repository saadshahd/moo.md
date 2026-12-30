#!/bin/bash
# Fails when skill-reach's lint reports an error or a warning on the skills of the
# plugins in .claude-plugin/marketplace.json. It lints a copy that holds only those,
# since eval fixtures and .claude/skills hold skills that never ship.
set -eu

cd "$(dirname "$0")/../.."
REACH=git+https://github.com/google/skill-reach@aa9bd3cc847827bc29963320ce227c9ee7c23d72

shipped=$(mktemp -d)
trap 'rm -rf "$shipped"' EXIT
for plugin in $(jq -r '.plugins[].name' .claude-plugin/marketplace.json); do
  mkdir "$shipped/$plugin"
  cp -R "$plugin/skills" "$shipped/$plugin/"
done
uvx --from "$REACH" reach lint --strict --skills "$shipped"
