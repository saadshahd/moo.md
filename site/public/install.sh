#!/bin/sh
# moo.md installer, served from main at https://roundup.sh/moo.
#
# It installs the release pinned in the block below, never main: Claude Code,
# opencode and Codex take the pinned commit, and Antigravity and the other
# agents take the plugin's release archive, installed only if its sha256
# matches the pin. site/tools/pin-release.sh rewrites the block.
#
# Claude Code found: ensures the marketplace is configured, updates it, installs
# and updates the plugins, keeps the marketplace entry on the pinned commit and
# sets the output style. Another agent found: copies the same plugins' skill files to the shared
# .agents folder, which Claude Code does not read, so no skill lands twice.
# Antigravity found: installs the same plugins natively. It reads the shared
# .agents folder too, so its skills.json hides the file copies from it alone.
# opencode found: installs the same plugins natively, as one opencode plugin.
# Codex found: installs the same plugins natively, after the file copies, so
# its config hides them from Codex alone.
# Run it again to update them all.
#
# Independent steps isolate failures: a non-blocking step that fails is recorded
# and reported in a final summary while remaining non-dependent steps continue.
#
# Everything runs inside main, called on the last line, so a download cut short
# runs nothing. Each command reads /dev/null: under `curl | sh` stdin is this
# script.
set -eu

MARKETPLACE_SOURCE="saadshahd/moo.md"
MARKETPLACE_NAME="moo.md"
PLUGINS="hope hold hunch craft structure design sound"
RELEASE_URL="${MOO_RELEASE_URL:-https://github.com/$MARKETPLACE_SOURCE/releases/download}"
OUTPUT_STYLE="hold:Plain"
OTHER_AGENT_HOMES=".codex .cursor .copilot .gemini"
SKILLS_CLI="skills@1.11.0"
SKILLS_AGENT="universal"
AGY_CONFIG="$HOME/.gemini/config"
CODEX_MARKETPLACE_NAME="moo-md"

# pins begin
PINS="hope 16.0.0 0e6e5717f9a7139afab2056d457cb8f603ee1f3ff447ce9c3ee068fa4061c365 eb767879e9942da067072da25b4fffdc2d53b36f
hold 5.2.1 982d780d53b883bd610349afee6b203c2d312b93786db256905e3c7a6eec719f a412aad29bcd1628aedd1a74da030d7a35a039c4
structure 0.2.0 fffce0af06ff3129bd2e3d957a8fc33dbd87992c03691eb159a28d90f22d6bb3 98e0a759aace76531ea7efcf3a6ac8f61a806c5c
sound 0.15.2 89a263e65d9641000bcebd2b0eecfe48e54810e2bdb97420e94f9101e82afaf2 a412aad29bcd1628aedd1a74da030d7a35a039c4
hunch 0.51.0 ef25d9bbaa3a92dee6d81cf4a4fa0f4fd0e17cb4069d01afe20bbd33ad1ce768 eb767879e9942da067072da25b4fffdc2d53b36f
craft 0.8.0 55b028bfd03ee9e4db0b5cda109c1ff62bbeb6b72af06bcc811d73522053498d 2c8d95f04dea82d4c9f826cd3289ee6031ee473d
design 0.6.0 911d750a072b0f4f2995ab306755af695df1f0e47e164403c36b54fcbf799446 eb767879e9942da067072da25b4fffdc2d53b36f"
MARKETPLACE_REF="eb767879e9942da067072da25b4fffdc2d53b36f"
# pins end

SUCCEEDED=""
FAILED=""
SKIPPED=""

say() {
  printf '%s\n' "$*"
}

die() {
  printf 'moo.md install failed: %s\n' "$*" >&2
  exit 1
}

try_run() {
  "$@" </dev/null
}

record_success() {
  if [ -n "$SUCCEEDED" ]; then
    SUCCEEDED="$SUCCEEDED
  - $*"
  else
    SUCCEEDED="  - $*"
  fi
}

record_failure() {
  printf 'moo.md install warning: %s\n' "$*" >&2
  if [ -n "$FAILED" ]; then
    FAILED="$FAILED
  - $*"
  else
    FAILED="  - $*"
  fi
}

record_skip() {
  if [ -n "$SKIPPED" ]; then
    SKIPPED="$SKIPPED
  - $*"
  else
    SKIPPED="  - $*"
  fi
}

has_command() {
  command -v "$1" >/dev/null 2>&1
}

pin_field() {
  printf '%s\n' "$PINS" | awk -v plugin="$1" -v field="$2" '$1 == plugin { print $field }'
}

sha256_of() {
  if has_command sha256sum; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1
}

# Downloads the plugin's pinned release archive and unpacks it to
# $VERIFIED/<plugin> only if its sha256 matches the pin, so an altered or
# swapped release installs nothing.
verified_plugin_dir() {
  [ -d "$VERIFIED/$1" ] && return 0
  version=$(pin_field "$1" 2)
  want=$(pin_field "$1" 3)
  archive="$VERIFIED/$1-$version.tar"
  if ! try_run curl -fsSL "$RELEASE_URL/$1@$version/$1-$version.tar" -o "$archive"; then
    record_failure "$1 $version release archive: could not download $RELEASE_URL/$1@$version/$1-$version.tar"
    return 1
  fi
  if [ "$(sha256_of "$archive")" != "$want" ]; then
    record_failure "$1 $version release archive does not match its pinned sha256 $want"
    return 1
  fi
  try_run tar -xf "$archive" -C "$VERIFIED"
}

has_claude_code() {
  has_command claude
}

has_agy() {
  has_command agy
}

has_codex() {
  has_command codex
}

has_other_agent() {
  for agent_home in $OTHER_AGENT_HOMES; do
    if [ -e "$HOME/$agent_home" ]; then
      return 0
    fi
  done
  return 1
}

claude_config_dir() {
  printf '%s\n' "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
}

# The entry always names moo.md's own source at the pinned commit, with no
# auto-update: it moves only when this script runs again. An entry that pins
# another commit or names another source makes `marketplace add` refuse.
settings_with_marketplace_and_style() {
  if has_command jq; then
    if [ -f "$1" ]; then cat "$1"; else printf '{}'; fi |
      jq --arg style "$OUTPUT_STYLE" --arg name "$MARKETPLACE_NAME" --arg repo "$MARKETPLACE_SOURCE" --arg ref "$MARKETPLACE_REF" '
        .outputStyle = $style
        | .extraKnownMarketplaces[$name] = ((.extraKnownMarketplaces[$name] // {}) + {source: {source: "github", repo: $repo, ref: $ref}} | del(.autoUpdate))
      '
  elif has_command node; then
    node -e '
      const fs = require("fs");
      const [file, outputStyle, name, repo, ref] = process.argv.slice(1);
      const settings = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
      const marketplaces = settings.extraKnownMarketplaces ?? {};
      const { autoUpdate, ...held } = marketplaces[name] ?? {};
      const entry = { ...held, source: { source: "github", repo, ref } };
      const extraKnownMarketplaces = { ...marketplaces, [name]: entry };
      console.log(JSON.stringify({ ...settings, outputStyle, extraKnownMarketplaces }, null, 2));
    ' "$1" "$OUTPUT_STYLE" "$MARKETPLACE_NAME" "$MARKETPLACE_SOURCE" "$MARKETPLACE_REF" </dev/null
  else
    printf 'no jq or node to edit %s. Set "outputStyle": "%s" in it, and in extraKnownMarketplaces set "%s" to {"source": {"source": "github", "repo": "%s", "ref": "%s"}}\n' \
      "$1" "$OUTPUT_STYLE" "$MARKETPLACE_NAME" "$MARKETPLACE_SOURCE" "$MARKETPLACE_REF" >&2
    return 1
  fi
}

declare_marketplace_and_style() {
  config=$(claude_config_dir)
  settings="$config/settings.json"
  updated=$(settings_with_marketplace_and_style "$settings") || return 1
  if ! mkdir -p "$config" || ! printf '%s\n' "$updated" >"$settings.tmp" || ! mv "$settings.tmp" "$settings"; then
    rm -f "$settings.tmp"
    return 1
  fi
}

# Claude Code refuses to add a name it already holds from another source, such
# as moo.md at an unpinned or older pinned commit. Removing it first lets the add go
# through; the plugins the remove uninstalls are installed again below.
ensure_claude_marketplace() {
  add_rc=0
  add_out=$(claude plugin marketplace add "$MARKETPLACE_SOURCE#$MARKETPLACE_REF" </dev/null 2>&1) || add_rc=$?
  [ -z "$add_out" ] || say "$add_out"
  if [ "$add_rc" -ne 0 ]; then
    case "$add_out" in
      *"different source"*)
        say "Claude Code: re-adding marketplace $MARKETPLACE_NAME from $MARKETPLACE_SOURCE at $MARKETPLACE_REF."
        try_run claude plugin marketplace remove "$MARKETPLACE_NAME" &&
          try_run claude plugin marketplace add "$MARKETPLACE_SOURCE#$MARKETPLACE_REF" && add_rc=0
        ;;
    esac
  fi
  if [ "$add_rc" -ne 0 ]; then
    record_failure "Claude Code marketplace: claude plugin marketplace add $MARKETPLACE_SOURCE#$MARKETPLACE_REF"
    record_skip "Claude Code plugins ($PLUGINS): skipped because marketplace $MARKETPLACE_NAME is not configured"
    return 1
  fi
}

# A stale entry in settings makes `marketplace add` refuse, and the add drops
# entry's settings, so the entry is written before and after it.
install_claude_code() {
  declare_marketplace_and_style 2>/dev/null || :
  ensure_claude_marketplace || return 1

  if ! try_run claude plugin marketplace update "$MARKETPLACE_NAME"; then
    record_failure "Claude Code marketplace update: claude plugin marketplace update $MARKETPLACE_NAME"
  fi

  claude_ok=""
  for plugin in $PLUGINS; do
    if try_run claude plugin install "$plugin@$MARKETPLACE_NAME" --scope user; then
      if try_run claude plugin update "$plugin@$MARKETPLACE_NAME"; then
        claude_ok="${claude_ok:+$claude_ok }$plugin"
      else
        record_failure "Claude Code plugin update: claude plugin update $plugin@$MARKETPLACE_NAME"
      fi
    else
      record_failure "Claude Code plugin install: claude plugin install $plugin@$MARKETPLACE_NAME --scope user"
      record_skip "Claude Code plugin update ($plugin@$MARKETPLACE_NAME): skipped because install failed"
    fi
  done

  style_ok=0
  if declare_marketplace_and_style; then
    style_ok=1
  else
    record_failure "Claude Code settings: could not set the marketplace source and outputStyle in $(claude_config_dir)/settings.json"
  fi

  if [ "$claude_ok" = "$PLUGINS" ] && [ "$style_ok" -eq 1 ]; then
    say "Claude Code: $PLUGINS installed at $MARKETPLACE_REF, output style $OUTPUT_STYLE. In an open session, run /reload-plugins."
    record_success "Claude Code: $PLUGINS installed at $MARKETPLACE_REF, output style $OUTPUT_STYLE"
  else
    if [ -n "$claude_ok" ]; then
      say "Claude Code: $claude_ok installed. In an open session, run /reload-plugins."
      record_success "Claude Code plugins: $claude_ok"
    fi
    if [ "$style_ok" -eq 1 ]; then
      record_success "Claude Code settings: marketplace pinned, output style $OUTPUT_STYLE"
    fi
  fi
}

install_agy_plugins() {
  agy_ok=""
  for plugin in $PLUGINS; do
    if verified_plugin_dir "$plugin" && try_run agy plugin install "$VERIFIED/$plugin"; then
      agy_ok="${agy_ok:+$agy_ok }$plugin"
    else
      record_failure "Antigravity plugin install: agy plugin install $VERIFIED/$plugin"
    fi
  done
  if [ "$agy_ok" = "$PLUGINS" ]; then
    say "Antigravity: $PLUGINS installed."
    record_success "Antigravity: $PLUGINS installed"
  elif [ -n "$agy_ok" ]; then
    say "Antigravity: $agy_ok installed."
    record_success "Antigravity plugins: $agy_ok"
  fi
}

# Antigravity reads the shared .agents folder, so each file copy would list
# beside its plugin's own skill. A top-level exclude in its personal skills.json
# hides a folder name from every location, and a plugin's skill keeps its
# prefixed name. The names come from the plugins as agy installed them.
hide_skill_files_from_agy() {
  if ! has_command node; then
    record_failure "Antigravity skill-file hiding: node not found to update $AGY_CONFIG/skills.json"
    return 1
  fi
  names=$(for plugin in $PLUGINS; do
    for skill in "$AGY_CONFIG/plugins/$plugin"/skills/*/; do
      [ -d "$skill" ] || continue
      basename "$skill"
    done
  done)
  if [ -z "$names" ]; then
    record_skip "Antigravity skill-file hiding: no installed agy plugin skills found under $AGY_CONFIG/plugins"
    return 1
  fi
  if ! node -e '
    const fs = require("fs");
    const path = require("path");
    const [file, rawNames] = process.argv.slice(1);
    const names = rawNames.split(/\r?\n/).filter(Boolean);
    const manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const exclude = [...new Set([...(manifest.exclude ?? []), ...names])];
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ ...manifest, exclude }, null, 2) + "\n");
  ' "$AGY_CONFIG/skills.json" "$names" </dev/null; then
    record_failure "Antigravity skill-file hiding: could not hide the skill files from agy in $AGY_CONFIG/skills.json"
    return 1
  fi
}

codex_home() {
  printf '%s\n' "${CODEX_HOME:-$HOME/.codex}"
}

# Codex lists a skill file copy in ~/.agents/skills beside its plugin's own
# skill. A disabled [[skills.config]] entry for the copy's path hides it alone.
hide_skill_files_from_codex() {
  config="$(codex_home)/config.toml"
  for skill in "$1"/skills/*/; do
    [ -d "$skill" ] || continue
    copy="$HOME/.agents/skills/$(basename "$skill")/SKILL.md"
    [ -f "$copy" ] || continue
    grep -Fqs "path = \"$copy\"" "$config" && continue
    printf '\n[[skills.config]]\npath = "%s"\nenabled = false\n' "$copy" >>"$config" || return 1
  done
}

# Codex refuses to add a name it already holds at another ref, so a marketplace
# pinned at an older release is removed first, as with Claude Code.
add_codex_marketplace() {
  add_out=$(codex plugin marketplace add "$MARKETPLACE_SOURCE" --ref "$MARKETPLACE_REF" </dev/null 2>&1) && {
    [ -z "$add_out" ] || say "$add_out"
    return 0
  }
  case "$add_out" in
    *"already added from a different source"*)
      try_run codex plugin marketplace remove "$CODEX_MARKETPLACE_NAME" &&
        try_run codex plugin marketplace add "$MARKETPLACE_SOURCE" --ref "$MARKETPLACE_REF"
      ;;
    *)
      say "$add_out"
      return 1
      ;;
  esac
}

# Codex installs plugins natively from the repo's .agents/plugins marketplace,
# named moo-md since Codex rejects a dot. A plugin cannot ship an agent, so
# fresh-reader is copied to Codex's agents folder. Codex omits skill
# descriptions by default, and moo's skills are picked by them.
install_codex_plugins() {
  if ! add_codex_marketplace; then
    record_failure "Codex marketplace: codex plugin marketplace add $MARKETPLACE_SOURCE --ref $MARKETPLACE_REF"
    record_skip "Codex plugins ($PLUGINS): skipped because marketplace $CODEX_MARKETPLACE_NAME is not configured"
    return 1
  fi
  if ! try_run codex plugin marketplace upgrade "$CODEX_MARKETPLACE_NAME"; then
    record_failure "Codex marketplace upgrade: codex plugin marketplace upgrade $CODEX_MARKETPLACE_NAME"
  fi
  codex_ok=""
  for plugin in $PLUGINS; do
    installed=$(codex plugin add "$plugin@$CODEX_MARKETPLACE_NAME" --json </dev/null) || {
      record_failure "Codex plugin install: codex plugin add $plugin@$CODEX_MARKETPLACE_NAME"
      continue
    }
    codex_ok="${codex_ok:+$codex_ok }$plugin"
    path=$(printf '%s\n' "$installed" | sed -n 's/.*"installedPath": *"\([^"]*\)".*/\1/p')
    if ! hide_skill_files_from_codex "$path"; then
      record_failure "Codex skill-file hiding: could not hide $plugin's file copies in $(codex_home)/config.toml"
    fi
    if [ "$plugin" = hope ] && ! { mkdir -p "$(codex_home)/agents" &&
      cp "$path/codex/agents/fresh-reader.toml" "$(codex_home)/agents/"; }; then
      record_failure "Codex agent: could not copy fresh-reader to $(codex_home)/agents"
    fi
  done
  if ! try_run codex features disable omit_skill_descriptions; then
    record_failure "Codex skill descriptions: codex features disable omit_skill_descriptions"
  fi
  if [ -n "$codex_ok" ]; then
    say "Codex: $codex_ok installed. Open /hooks in Codex once to trust the hope, hold and hunch hooks."
    record_success "Codex: $codex_ok installed"
  fi
}

install_other_agents() {
  if ! has_command npx; then
    record_failure "Other agents: found another agent but no npx (install Node.js, then run this again)"
    if has_agy; then
      record_skip "Antigravity skill-file hiding: skipped because no skill files were copied"
    fi
    return 1
  fi
  skills_ok=""
  for plugin in $PLUGINS; do
    if verified_plugin_dir "$plugin" && try_run npx --yes "$SKILLS_CLI" add "$VERIFIED/$plugin" \
      --global --agent "$SKILLS_AGENT" --skill '*' --yes; then
      skills_ok="${skills_ok:+$skills_ok }$plugin"
    else
      record_failure "Other agents skill files ($plugin): npx --yes $SKILLS_CLI add $VERIFIED/$plugin --global --agent $SKILLS_AGENT --skill '*' --yes"
    fi
  done
  if [ "$skills_ok" = "$PLUGINS" ]; then
    say "Other agents: skill files copied. They drop the plugin prefix: hope:intent is intent."
    record_success "Other agents: skill files copied ($PLUGINS)"
  elif [ -n "$skills_ok" ]; then
    say "Other agents: skill files copied for $skills_ok. They drop the plugin prefix: hope:intent is intent."
    record_success "Other agents: skill files copied ($skills_ok)"
  fi
  if has_agy; then
    if [ -n "$skills_ok" ]; then
      if hide_skill_files_from_agy; then
        say "Antigravity: skill files hidden, so each skill lists once."
        record_success "Antigravity: skill files hidden in $AGY_CONFIG/skills.json"
      fi
    else
      record_skip "Antigravity skill-file hiding: skipped because no skill files were copied"
    fi
  fi
}

has_opencode() {
  has_command opencode
}

# opencode loads the whole repo as one plugin, each skill under its plugin's
# name. Its spec names the pinned commit, so it moves only when this script runs again.
install_opencode_plugin() {
  if try_run opencode plugin add "github:$MARKETPLACE_SOURCE#$MARKETPLACE_REF"; then
    say "opencode: $PLUGINS installed. Restart open sessions."
    record_success "opencode: $PLUGINS installed"
  else
    record_failure "opencode plugin install: opencode plugin add github:$MARKETPLACE_SOURCE#$MARKETPLACE_REF"
  fi
}

main() {
  VERIFIED=$(mktemp -d)
  trap 'rm -rf "$VERIFIED"' EXIT
  if ! has_claude_code && ! has_agy && ! has_opencode && ! has_codex && ! has_other_agent; then
    die "found no Claude Code, no agy, no opencode, no codex and none of: $OTHER_AGENT_HOMES (under $HOME). For any other agent: npx $SKILLS_CLI add $MARKETPLACE_SOURCE"
  fi
  if has_claude_code; then
    install_claude_code || true
  fi
  if has_agy; then
    install_agy_plugins || true
  fi
  if has_other_agent; then
    install_other_agents || true
  fi
  if has_opencode; then
    install_opencode_plugin || true
  fi
  if has_codex; then
    install_codex_plugins || true
  fi
  if [ -n "$FAILED" ]; then
    printf '\nmoo.md install finished with errors:\n' >&2
    if [ -n "$SUCCEEDED" ]; then
      printf 'Succeeded:\n%s\n' "$SUCCEEDED" >&2
    fi
    if [ -n "$SKIPPED" ]; then
      printf 'Skipped:\n%s\n' "$SKIPPED" >&2
    fi
    printf 'Failed:\n%s\n' "$FAILED" >&2
    exit 1
  fi
}

main "$@"
