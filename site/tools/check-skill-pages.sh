#!/bin/bash
# Fails when a skill of a plugin in .claude-plugin/marketplace.json has no
# MOVES entry in site/src/move-registry/<plugin>.ts, or its entry names no page under
# site/src/content/docs/. A skill is a <plugin>/skills/<name>/ folder that
# holds SKILL.md.
set -eu

cd "$(dirname "$0")/../.."
REGISTRY=site/src/move-registry
DOCS=site/src/content/docs

entries=$(awk -F'"' '/^    id: "/ { id = $2 } /^    slug: "/ { slug = $2 } /^    plugin: "/ { print $2 "/" slug, id }' "$REGISTRY"/*.ts)

status=0
for plugin in $(jq -r '.plugins[].name' .claude-plugin/marketplace.json); do
  for skill_md in "$plugin"/skills/*/SKILL.md; do
    [ -e "$skill_md" ] || continue
    skill=$(basename "$(dirname "$skill_md")")
    page=$(printf '%s\n' "$entries" | awk -v key="$plugin/$skill" '$1 == key { print $2 }')
    if [ -z "$page" ]; then
      echo "$skill_md: no MOVES entry in $REGISTRY"
      status=1
    elif [ ! -e "$DOCS/$page.mdx" ]; then
      echo "$skill_md: no page at $DOCS/$page.mdx"
      status=1
    fi
  done
done
exit $status
