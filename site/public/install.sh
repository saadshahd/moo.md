#!/bin/sh
# moo.md installer, served from main at https://roundup.sh/moo.
#
# Claude Code found: ensures the marketplace is configured, updates it, installs
# and updates the plugins, turns on marketplace auto-update and sets the output
# style. Another agent found: copies the same plugins' skill files to the shared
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
OUTPUT_STYLE="hold:Plain"
OTHER_AGENT_HOMES=".codex .cursor .copilot .gemini"
SKILLS_CLI="skills@latest"
SKILLS_AGENT="universal"
AGY_CONFIG="$HOME/.gemini/config"
CODEX_MARKETPLACE_NAME="moo-md"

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

has_claude_marketplace() {
  mp_list=$(claude plugin marketplace list --json </dev/null 2>/dev/null) || mp_list=""
  if [ -n "$mp_list" ]; then
    if has_command jq; then
      if printf '%s\n' "$mp_list" | jq -e 'type == "array"' >/dev/null 2>&1; then
        printf '%s\n' "$mp_list" | jq -e --arg name "$MARKETPLACE_NAME" 'any(.[]; .name == $name)' >/dev/null 2>&1
        return $?
      fi
    elif has_command node; then
      rc=0
      printf '%s\n' "$mp_list" | node -e '
        const fs = require("fs");
        const name = process.argv[1];
        const list = JSON.parse(fs.readFileSync(0, "utf8"));
        if (!Array.isArray(list)) process.exit(2);
        process.exit(list.some((m) => m && m.name === name) ? 0 : 1);
      ' "$MARKETPLACE_NAME" >/dev/null 2>&1 || rc=$?
      if [ "$rc" -eq 0 ] || [ "$rc" -eq 1 ]; then
        return "$rc"
      fi
    else
      printf '%s\n' "$mp_list" | grep -Fq "\"name\": \"$MARKETPLACE_NAME\"" && return 0
      printf '%s\n' "$mp_list" | grep -Fq "\"name\":\"$MARKETPLACE_NAME\"" && return 0
      case "$mp_list" in
        \[*) return 1 ;;
      esac
    fi
  fi
  known="$(claude_config_dir)/plugins/known_marketplaces.json"
  if [ -f "$known" ]; then
    if has_command jq; then
      jq -e --arg name "$MARKETPLACE_NAME" 'has($name)' "$known" >/dev/null 2>&1
      return $?
    elif has_command node; then
      node -e '
        const fs = require("fs");
        const [file, name] = process.argv.slice(1);
        const known = JSON.parse(fs.readFileSync(file, "utf8"));
        process.exit(Object.prototype.hasOwnProperty.call(known, name) ? 0 : 1);
      ' "$known" "$MARKETPLACE_NAME" >/dev/null 2>&1
      return $?
    else
      grep -Fq "\"$MARKETPLACE_NAME\"" "$known"
      return $?
    fi
  fi
  return 1
}

unpin_claude_marketplace_setting() {
  settings="$(claude_config_dir)/settings.json"
  [ -f "$settings" ] || return 0
  updated=""
  if has_command jq; then
    updated=$(jq --arg name "$MARKETPLACE_NAME" --arg repo "$MARKETPLACE_SOURCE" '
      if (.extraKnownMarketplaces[$name].source? | type == "object" and .source == "github" and .repo == $repo and (has("ref") or has("sha"))) then
        .extraKnownMarketplaces[$name].source |= del(.ref, .sha)
      else
        empty
      end
    ' "$settings" </dev/null 2>/dev/null) || return 0
  elif has_command node; then
    updated=$(node -e '
      const fs = require("fs");
      const [file, name, repo] = process.argv.slice(1);
      const settings = JSON.parse(fs.readFileSync(file, "utf8"));
      const src = settings?.extraKnownMarketplaces?.[name]?.source;
      if (src && src.source === "github" && src.repo === repo && ("ref" in src || "sha" in src)) {
        const nextSrc = { ...src };
        delete nextSrc.ref;
        delete nextSrc.sha;
        settings.extraKnownMarketplaces[name] = { ...settings.extraKnownMarketplaces[name], source: nextSrc };
        console.log(JSON.stringify(settings, null, 2));
      }
    ' "$settings" "$MARKETPLACE_NAME" "$MARKETPLACE_SOURCE" </dev/null 2>/dev/null) || return 0
  fi
  if [ -n "$updated" ]; then
    if printf '%s\n' "$updated" >"$settings.tmp" && mv "$settings.tmp" "$settings"; then
      return 0
    fi
    rm -f "$settings.tmp"
  fi
}

ensure_claude_marketplace() {
  unpin_claude_marketplace_setting
  add_rc=0
  add_out=$(claude plugin marketplace add "$MARKETPLACE_SOURCE" </dev/null 2>&1) || add_rc=$?
  if [ "$add_rc" -eq 0 ]; then
    [ -z "$add_out" ] || say "$add_out"
    return 0
  fi
  if has_claude_marketplace; then
    say "Claude Code: marketplace $MARKETPLACE_NAME is already configured; keeping existing source."
    return 0
  fi
  [ -z "$add_out" ] || printf '%s\n' "$add_out" >&2
  record_failure "Claude Code marketplace: claude plugin marketplace add $MARKETPLACE_SOURCE"
  record_skip "Claude Code plugins ($PLUGINS) and settings: skipped because marketplace $MARKETPLACE_NAME is not configured"
  return 1
}

# Claude Code leaves auto-update off for every marketplace Anthropic does not
# run. A missing marketplace entry takes its source from known_marketplaces.json,
# $2, so no entry is written without one.
settings_with_style_and_auto_update() {
  if has_command jq; then
    if [ -f "$1" ]; then
      jq --arg style "$OUTPUT_STYLE" --arg name "$MARKETPLACE_NAME" --slurpfile known "$2" '
        .outputStyle = $style
        | .extraKnownMarketplaces[$name] = (.extraKnownMarketplaces[$name] // {source: $known[0][$name].source})
        | if .extraKnownMarketplaces[$name].source == null then error("no source for \($name)") else . end
        | .extraKnownMarketplaces[$name].autoUpdate = true
      ' "$1" </dev/null
    else
      jq -n --arg style "$OUTPUT_STYLE" --arg name "$MARKETPLACE_NAME" --slurpfile known "$2" '
        {outputStyle: $style}
        | .extraKnownMarketplaces[$name] = {source: $known[0][$name].source}
        | if .extraKnownMarketplaces[$name].source == null then error("no source for \($name)") else . end
        | .extraKnownMarketplaces[$name].autoUpdate = true
      ' </dev/null
    fi
  elif has_command node; then
    node -e '
      const fs = require("fs");
      const [file, knownFile, outputStyle, name] = process.argv.slice(1);
      const read = (path) => JSON.parse(fs.readFileSync(path, "utf8"));
      const settings = fs.existsSync(file) ? read(file) : {};
      const known = read(knownFile);
      const marketplaces = settings.extraKnownMarketplaces ?? {};
      const entry = marketplaces[name] ?? { source: known[name]?.source };
      if (entry.source == null) throw new Error("no source for " + name);
      const extraKnownMarketplaces = { ...marketplaces, [name]: { ...entry, autoUpdate: true } };
      console.log(JSON.stringify({ ...settings, outputStyle, extraKnownMarketplaces }, null, 2));
    ' "$1" "$2" "$OUTPUT_STYLE" "$MARKETPLACE_NAME" </dev/null
  else
    printf 'no jq or node to edit %s. Set "outputStyle": "%s" in it, and "autoUpdate": true in the "%s" entry of extraKnownMarketplaces\n' \
      "$1" "$OUTPUT_STYLE" "$MARKETPLACE_NAME" >&2
    return 1
  fi
}

set_style_and_auto_update() {
  config=$(claude_config_dir)
  settings="$config/settings.json"
  known="$config/plugins/known_marketplaces.json"
  if ! updated=$(settings_with_style_and_auto_update "$settings" "$known"); then
    record_failure "Claude Code settings: could not set outputStyle and auto-update in $settings"
    return 1
  fi
  if ! mkdir -p "$config" || ! printf '%s\n' "$updated" >"$settings.tmp" || ! mv "$settings.tmp" "$settings"; then
    rm -f "$settings.tmp"
    record_failure "Claude Code settings: could not write $settings"
    return 1
  fi
}

install_claude_code() {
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
  if set_style_and_auto_update; then
    style_ok=1
  fi

  if [ "$claude_ok" = "$PLUGINS" ] && [ "$style_ok" -eq 1 ]; then
    say "Claude Code: $PLUGINS installed, auto-update on, output style $OUTPUT_STYLE. In an open session, run /reload-plugins."
    record_success "Claude Code: $PLUGINS installed, auto-update on, output style $OUTPUT_STYLE"
  else
    if [ -n "$claude_ok" ]; then
      say "Claude Code: $claude_ok installed. In an open session, run /reload-plugins."
      record_success "Claude Code plugins: $claude_ok"
    fi
    if [ "$style_ok" -eq 1 ]; then
      record_success "Claude Code settings: auto-update on, output style $OUTPUT_STYLE"
    fi
  fi
}

install_agy_plugins() {
  agy_ok=""
  for plugin in $PLUGINS; do
    if try_run agy plugin install "https://github.com/$MARKETPLACE_SOURCE/tree/main/$plugin"; then
      agy_ok="${agy_ok:+$agy_ok }$plugin"
    else
      record_failure "Antigravity plugin install: agy plugin install https://github.com/$MARKETPLACE_SOURCE/tree/main/$plugin"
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

# Codex installs plugins natively from the repo's .agents/plugins marketplace,
# named moo-md since Codex rejects a dot. A plugin cannot ship an agent, so
# fresh-reader is copied to Codex's agents folder. Codex omits skill
# descriptions by default, and moo's skills are picked by them.
install_codex_plugins() {
  if ! try_run codex plugin marketplace add "$MARKETPLACE_SOURCE"; then
    record_failure "Codex marketplace: codex plugin marketplace add $MARKETPLACE_SOURCE"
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
    if try_run npx --yes "$SKILLS_CLI" add "$MARKETPLACE_SOURCE/$plugin" \
      --global --agent "$SKILLS_AGENT" --skill '*' --yes; then
      skills_ok="${skills_ok:+$skills_ok }$plugin"
    else
      record_failure "Other agents skill files ($plugin): npx --yes $SKILLS_CLI add $MARKETPLACE_SOURCE/$plugin --global --agent $SKILLS_AGENT --skill '*' --yes"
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
# name. Its spec follows main, so opencode updates it on start.
install_opencode_plugin() {
  if try_run opencode plugin add "github:$MARKETPLACE_SOURCE#main"; then
    say "opencode: $PLUGINS installed. Restart open sessions."
    record_success "opencode: $PLUGINS installed"
  else
    record_failure "opencode plugin install: opencode plugin add github:$MARKETPLACE_SOURCE#main"
  fi
}

main() {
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
