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
#   curl -fsSL https://roundup.sh/moo | sh -s -- --plugins eng
#   curl -fsSL https://roundup.sh/moo | sh -s -- --plugins ui,sound
#   curl -fsSL https://roundup.sh/moo | sh -s -- --uninstall
#
# With no option it installs the core pack. --plugins takes packs and plugins,
# and adds hope, which the others depend on. A run also updates every moo.md
# plugin an earlier run installed, so it never removes one. Each install is
# recorded in $XDG_STATE_HOME/moo.md/installed.json (by default under
# ~/.local/state), and --uninstall removes only what is recorded.
# On Windows, run it inside WSL2.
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
CORE_PACK="hope hold structure"
ENG_PACK="hope hold structure sound hunch"
UI_PACK="hope hold structure design"
MEDIA_PACK="hope hold structure craft"
PACKS="core eng ui media all"
RELEASE_URL="${MOO_RELEASE_URL:-https://github.com/$MARKETPLACE_SOURCE/releases/download}"
OUTPUT_STYLE="hold:Plain"
OTHER_AGENT_HOMES=".codex .cursor .copilot .gemini"
SKILLS_CLI="skills@1.11.0"
SKILLS_AGENT="universal"
AGY_CONFIG="$HOME/.gemini/config"
CODEX_MARKETPLACE_NAME="moo-md"
MANIFEST="${XDG_STATE_HOME:-$HOME/.local/state}/moo.md/installed.json"
CLAUDE_MARKETPLACE_ENTRY="extraKnownMarketplaces/$MARKETPLACE_NAME"

# pins begin
PINS="hope 17.1.0 4d6217ea5b0c5e7d223897aa7b496ce6f638d2613d87a665005730eac54cbcdb 8f470cefc7221921929410b9b1a7a3cea21ab3b5
hold 6.1.0 af796c7a31fa0a973bbe0052b93f47c841a2011b06694bd8ed989bb2fd6fdbf0 82b7dfd975ab01f52b2846065abdd818aa6a2f04
structure 0.2.1 56dce646be31de960b1d32aee68a397f0eca22ef5ab615184c106fca5dbcffe4 82b7dfd975ab01f52b2846065abdd818aa6a2f04
sound 0.16.0 c7212553f5a32c21f238c3d54555dbdc8cd75410b98ef4b8fd4000f905b26084 82b7dfd975ab01f52b2846065abdd818aa6a2f04
hunch 0.56.0 2cccc4784c3d6b5511e03e6eba85e194c0ff3671a4ba8bdc64425c74bdc49883 8f470cefc7221921929410b9b1a7a3cea21ab3b5
craft 0.8.1 fa290218ece3fd1b2dbbb618f0220cc5f07facab116470f0c6155ab8d5d9648a 82b7dfd975ab01f52b2846065abdd818aa6a2f04
design 0.6.2 73cedd4eb703fd1a5b8bdfb62fddff8e93fe80e62d037e6c416459725cc4ac67 82b7dfd975ab01f52b2846065abdd818aa6a2f04"
MARKETPLACE_REF="8f470cefc7221921929410b9b1a7a3cea21ab3b5"
# pins end

SUCCEEDED=""
FAILED=""
SKIPPED=""
ACTION=""
SELECTED="$CORE_PACK"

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
  case "$FAILED" in *"$*"*) return 0 ;; esac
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

includes() {
  case " $1 " in *" $2 "*) return 0 ;; *) return 1 ;; esac
}

selected() {
  includes "$SELECTED" "$1"
}

# Prints the named plugins once each, in the order of $PLUGINS, hope first.
in_install_order() {
  ordered=""
  for known in $PLUGINS; do
    ! includes "$*" "$known" || ordered="${ordered:+$ordered }$known"
  done
  say "$ordered"
}

plugins_named_by() {
  case "$1" in
    core) say "$CORE_PACK" ;;
    eng) say "$ENG_PACK" ;;
    ui) say "$UI_PACK" ;;
    media) say "$MEDIA_PACK" ;;
    all) say "$PLUGINS" ;;
    *) includes "$PLUGINS" "$1" && say "$1" ;;
  esac
}

select_plugins() {
  requested=""
  for name in $(printf '%s' "$1" | tr ',' ' '); do
    requested="$requested $(plugins_named_by "$name")" ||
      die "unknown pack or plugin $name; choose from the packs $PACKS or the plugins $PLUGINS"
  done
  [ -n "$requested" ] ||
    die "--plugins needs a comma-separated list from the packs $PACKS or the plugins $PLUGINS"
  if ! includes "$requested" hope; then
    say "Note: adding hope, which every other moo.md plugin depends on."
  fi
  SELECTED=$(in_install_order hope $requested)
}

parse_args() {
  while [ $# -gt 0 ]; do
    [ -z "$ACTION" ] || die "use either --plugins or --uninstall, once"
    case "$1" in
      --plugins)
        ACTION=install
        select_plugins "${2:-}"
        shift
        ;;
      --uninstall) ACTION=uninstall ;;
      *) die "unknown option $1; use --plugins <pack or plugin,...> or --uninstall" ;;
    esac
    shift
  done
}

# Replaces a file in one step, keeping its mode and, when it is a symlink, the link.
write_atomic() {
  target=$1
  while [ -L "$target" ]; do
    link=$(readlink "$target")
    case "$link" in
      /*) target=$link ;;
      *) target="$(dirname "$target")/$link" ;;
    esac
  done
  draft="$target.tmp.$$"
  mkdir -p "$(dirname "$target")" &&
    { [ ! -e "$target" ] || cp -p "$target" "$draft"; } &&
    printf '%s\n' "$2" >"$draft" &&
    mv "$draft" "$target" && return 0
  rm -f "$draft"
  return 1
}

# json_edit <file> [<operation> <path> <value>]... with keys in a path split by "/".
# set: write the text. mark: write true. add: union the lines into a list.
# drop: take the lines out of a list, and the list too once empty.
# unset: delete if it still equals the value. del: delete.
json_edit() {
  file=$1
  shift
  if has_command node; then
    edited=$(node -e '
      const fs = require("fs");
      const [file, ...edits] = process.argv.slice(1);
      const root = JSON.parse((fs.existsSync(file) && fs.readFileSync(file, "utf8")) || "{}");
      const lines = (text) => text.split("\n").filter(Boolean);
      const operations = {
        set: (old, value) => value,
        mark: () => true,
        add: (old = [], value) => [...new Set([...old, ...lines(value)])],
        drop: (old = [], value) => {
          const left = old.filter((item) => !lines(value).includes(item));
          return left.length ? left : undefined;
        },
        unset: (old, value) => (old === value ? undefined : old),
        del: () => undefined,
      };
      while (edits.length) {
        const [operation, path, value] = edits.splice(0, 3);
        const keys = path.split("/");
        const last = keys.pop();
        const parent = keys.reduce((node, key) => (node[key] = node[key] || {}), root);
        parent[last] = operations[operation](parent[last], value);
      }
      console.log(JSON.stringify(root, null, 2));
    ' "$file" "$@" </dev/null) || return 1
  elif has_command jq; then
    edited=$(if [ -s "$file" ]; then cat "$file"; else printf '{}'; fi | jq '
      $ARGS.positional as $edits
      | reduce range(0; $edits | length; 3) as $i (.;
          $edits[$i] as $operation
          | ($edits[$i + 1] | split("/")) as $path
          | $edits[$i + 2] as $value
          | ($value | split("\n") | map(select(. != ""))) as $lines
          | getpath($path) as $old
          | if $operation == "set" then setpath($path; $value)
            elif $operation == "mark" then setpath($path; true)
            elif $operation == "add" then setpath($path; ($old // []) + ($lines - ($old // [])))
            elif $operation == "drop" and (($old // []) - $lines) != [] then setpath($path; $old - $lines)
            elif $operation == "unset" and $old != $value then .
            else delpaths([$path]) end)
    ' --args "$@") || return 1
  else
    printf 'no node or jq to edit %s\n' "$file" >&2
    return 1
  fi
  write_atomic "$file" "$edited"
}

# Prints the value at a "/" path, a list one item per line, and nothing if absent.
json_read() {
  [ -f "$1" ] || return 0
  if has_command node; then
    node -e '
      const [file, path] = process.argv.slice(1);
      const root = JSON.parse(require("fs").readFileSync(file, "utf8"));
      const value = path.split("/").reduce((node, key) => (node || {})[key], root);
      [].concat(value === undefined ? [] : value).forEach((item) => console.log(String(item)));
    ' "$1" "$2" </dev/null
  else
    jq -r --arg path "$2" 'getpath($path | split("/")) | if type == "array" then .[] else . // empty end' "$1"
  fi
}

owned() {
  json_read "$MANIFEST" "$1"
}

record_owned() {
  [ -f "$MANIFEST" ] || write_atomic "$MANIFEST" '{
  "version": 1,
  "installedAt": "",
  "ref": "",
  "plugins": [],
  "claude": { "plugins": [], "setOutputStyle": false, "setMarketplacePin": false },
  "agy": { "plugins": [], "excludedSkills": [] },
  "codex": { "plugins": [], "disabledSkillPaths": [], "copiedFreshReaderSha256": "", "setSkillDescriptions": false },
  "opencode": { "spec": "" },
  "skillFiles": []
}' && json_edit "$MANIFEST" "$@" \
    set installedAt "$(date -u +%Y-%m-%dT%H:%M:%SZ)" set ref "$MARKETPLACE_REF" ||
    record_failure "Install record: could not write $MANIFEST, so --uninstall would leave files behind (it needs node or jq)"
}

skill_names() {
  for skill in "$1"/skills/*/SKILL.md; do
    [ ! -f "$skill" ] || basename "$(dirname "$skill")"
  done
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

# Prints the moo.md plugins this machine already holds: the recorded ones, and
# those of an installer that kept no record, as each CLI's own files name them.
installed_plugins() {
  owned plugins 2>/dev/null || :
  tr ',{' '[\n*]' 2>/dev/null <"$(claude_config_dir)/settings.json" |
    sed -n "s/^ *\"\([a-z]*\)@$MARKETPLACE_NAME\" *:.*/\1/p"
  sed -n "s/^\[plugins\.\"\([a-z]*\)@$CODEX_MARKETPLACE_NAME\"\].*/\1/p" "$(codex_home)/config.toml" 2>/dev/null || :
  for plugin in $PLUGINS; do
    ! agy_holds "$plugin" || say "$plugin"
  done
}

agy_holds() {
  grep -Fqs "${MARKETPLACE_SOURCE%%/*}" "$AGY_CONFIG/plugins/$1/.claude-plugin/plugin.json"
}

# Installers that kept no record hid every folder under an agy plugin's skills,
# also one that holds no skill, and always turned on Codex's skill descriptions.
# The install below replaces those folders, so their names are recorded first.
record_earlier_install() {
  [ ! -f "$MANIFEST" ] || return 0
  hidden=$(for plugin in $PLUGINS; do
    agy_holds "$plugin" || continue
    for folder in "$AGY_CONFIG/plugins/$plugin"/skills/*/; do
      [ ! -d "$folder" ] || basename "$folder"
    done
  done)
  [ -z "$hidden" ] || record_owned add agy/excludedSkills "$hidden"
  if grep -Fqs "@$CODEX_MARKETPLACE_NAME\"]" "$(codex_home)/config.toml" && codex_shows_skill_descriptions; then
    record_owned mark codex/setSkillDescriptions ""
  fi
}

# A marketplace at another commit is removed and added again, which uninstalls
# its plugins, so a run installs the earlier ones beside the selected ones.
keep_installed_plugins() {
  asked=$SELECTED
  installed=$(installed_plugins)
  SELECTED=$(in_install_order $asked $installed)
  [ "$SELECTED" = "$asked" ] || say "Installing $SELECTED: $asked, and the plugins installed earlier."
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
declare_marketplace_and_style() {
  settings="$(claude_config_dir)/settings.json"
  set -- \
    del "$CLAUDE_MARKETPLACE_ENTRY/source" "" \
    set "$CLAUDE_MARKETPLACE_ENTRY/source/source" github \
    set "$CLAUDE_MARKETPLACE_ENTRY/source/repo" "$MARKETPLACE_SOURCE" \
    set "$CLAUDE_MARKETPLACE_ENTRY/source/ref" "$MARKETPLACE_REF" \
    del "$CLAUDE_MARKETPLACE_ENTRY/autoUpdate" ""
  ! selected hold || set -- "$@" set outputStyle "$OUTPUT_STYLE"
  json_edit "$settings" "$@" || return 1
  record_owned mark claude/setMarketplacePin ""
  ! selected hold || record_owned mark claude/setOutputStyle ""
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
    record_skip "Claude Code plugins ($SELECTED): skipped because marketplace $MARKETPLACE_NAME is not configured"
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
  for plugin in $SELECTED; do
    if try_run claude plugin install "$plugin@$MARKETPLACE_NAME" --scope user; then
      record_owned add plugins "$plugin" add claude/plugins "$plugin"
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
    record_failure "Claude Code settings: could not set the marketplace source and output style in $(claude_config_dir)/settings.json"
  fi

  style_note=""
  ! selected hold || style_note=", output style $OUTPUT_STYLE"
  if [ "$claude_ok" = "$SELECTED" ] && [ "$style_ok" -eq 1 ]; then
    say "Claude Code: $SELECTED installed at $MARKETPLACE_REF$style_note. In an open session, run /reload-plugins."
    record_success "Claude Code: $SELECTED installed at $MARKETPLACE_REF$style_note"
  else
    if [ -n "$claude_ok" ]; then
      say "Claude Code: $claude_ok installed. In an open session, run /reload-plugins."
      record_success "Claude Code plugins: $claude_ok"
    fi
    if [ "$style_ok" -eq 1 ]; then
      record_success "Claude Code settings: marketplace pinned$style_note"
    fi
  fi
}

install_agy_plugins() {
  agy_ok=""
  for plugin in $SELECTED; do
    if verified_plugin_dir "$plugin" && try_run agy plugin install "$VERIFIED/$plugin"; then
      record_owned add plugins "$plugin" add agy/plugins "$plugin"
      agy_ok="${agy_ok:+$agy_ok }$plugin"
    else
      record_failure "Antigravity plugin install: agy plugin install $VERIFIED/$plugin"
    fi
  done
  if [ "$agy_ok" = "$SELECTED" ]; then
    say "Antigravity: $SELECTED installed."
    record_success "Antigravity: $SELECTED installed"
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
  hidden="$AGY_CONFIG/skills.json"
  names=$(for plugin in $SELECTED; do skill_names "$AGY_CONFIG/plugins/$plugin"; done)
  if [ -z "$names" ]; then
    record_skip "Antigravity skill-file hiding: no installed agy plugin skills found under $AGY_CONFIG/plugins"
    return 1
  fi
  if ! json_edit "$hidden" add exclude "$names"; then
    record_failure "Antigravity skill-file hiding: could not hide the skill files from agy in $hidden"
    return 1
  fi
  record_owned add agy/excludedSkills "$names"
}

codex_home() {
  printf '%s\n' "${CODEX_HOME:-$HOME/.codex}"
}

# Prints Codex's config without the moo.md markers and without the disabled
# entries for the given skill paths, wherever they sit: earlier installers wrote
# them unmarked, and Codex may write the user's own tables between the markers.
codex_config_without_skills() {
  if [ -f "$2" ]; then cat "$2"; fi | SKILL_PATHS=$1 awk '
    BEGIN {
      count = split(ENVIRON["SKILL_PATHS"], paths, "\n")
      for (i = 1; i <= count; i++) ours["path = \"" paths[i] "\""] = paths[i] != ""
    }
    function print_blanks() { for (; blanks > 0; blanks--) print "" }
    function drop_blank() { if (blanks > 0) blanks-- }
    function end_entry() {
      if (entry == "") return
      if (is_ours) drop_blank()
      else { print_blanks(); printf "%s", entry }
      entry = ""
    }
    entry != "" && /^(path|enabled) *=/ { entry = entry $0 "\n"; is_ours = is_ours || ours[$0]; next }
    { end_entry() }
    $0 == "# moo.md:begin" { drop_blank(); next }
    $0 == "# moo.md:end" { next }
    $0 == "[[skills.config]]" { entry = $0 "\n"; is_ours = 0; next }
    $0 == "" { blanks++; next }
    { print_blanks(); print }
    END { end_entry(); print_blanks() }
  '
}

# Codex lists a skill file copy in ~/.agents/skills beside its plugin's own
# skill. A disabled [[skills.config]] entry for the copy's path hides it alone.
hide_skill_files_from_codex() {
  config="$(codex_home)/config.toml"
  paths=$(printf '%s\n%s\n' "$(owned codex/disabledSkillPaths)" "$1" | awk 'NF && !seen[$0]++')
  [ -n "$paths" ] || return 0
  kept=$(codex_config_without_skills "$paths" "$config") &&
    write_atomic "$config" "$kept

# moo.md:begin
$(printf '%s\n' "$paths" | awk 'NR > 1 { print "" } { printf "[[skills.config]]\npath = \"%s\"\nenabled = false\n", $0 }')
# moo.md:end" || return 1
  record_owned add codex/disabledSkillPaths "$paths"
}

copy_fresh_reader() {
  agents="$(codex_home)/agents"
  mkdir -p "$agents" && cp "$1/codex/agents/fresh-reader.toml" "$agents/" || return 1
  record_owned set codex/copiedFreshReaderSha256 "$(sha256_of "$agents/fresh-reader.toml")"
}

codex_shows_skill_descriptions() {
  grep -Eqs '^omit_skill_descriptions *= *false' "$(codex_home)/config.toml"
}

show_skill_descriptions_in_codex() {
  ! codex_shows_skill_descriptions || return 0
  try_run codex features disable omit_skill_descriptions || return 1
  record_owned mark codex/setSkillDescriptions ""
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
    record_skip "Codex plugins ($SELECTED): skipped because marketplace $CODEX_MARKETPLACE_NAME is not configured"
    return 1
  fi
  if ! try_run codex plugin marketplace upgrade "$CODEX_MARKETPLACE_NAME"; then
    record_failure "Codex marketplace upgrade: codex plugin marketplace upgrade $CODEX_MARKETPLACE_NAME"
  fi
  codex_ok=""
  copies=""
  for plugin in $SELECTED; do
    installed=$(codex plugin add "$plugin@$CODEX_MARKETPLACE_NAME" --json </dev/null) || {
      record_failure "Codex plugin install: codex plugin add $plugin@$CODEX_MARKETPLACE_NAME"
      continue
    }
    record_owned add plugins "$plugin" add codex/plugins "$plugin"
    codex_ok="${codex_ok:+$codex_ok }$plugin"
    path=$(printf '%s\n' "$installed" | sed -n 's/.*"installedPath": *"\([^"]*\)".*/\1/p')
    for skill in $(skill_names "$path"); do
      copy="$HOME/.agents/skills/$skill/SKILL.md"
      [ ! -f "$copy" ] || copies="$copies$copy
"
    done
    if [ "$plugin" = hope ] && ! copy_fresh_reader "$path"; then
      record_failure "Codex agent: could not copy fresh-reader to $(codex_home)/agents"
    fi
  done
  if ! show_skill_descriptions_in_codex; then
    record_failure "Codex skill descriptions: codex features disable omit_skill_descriptions"
  fi
  if ! hide_skill_files_from_codex "$copies"; then
    record_failure "Codex skill-file hiding: could not hide the file copies in $(codex_home)/config.toml"
  fi
  if [ -n "$codex_ok" ]; then
    say "Codex: $codex_ok installed. Open /hooks in Codex once to trust the hooks."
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
  for plugin in $SELECTED; do
    if verified_plugin_dir "$plugin" && try_run npx --yes "$SKILLS_CLI" add "$VERIFIED/$plugin" \
      --global --agent "$SKILLS_AGENT" --skill '*' --yes; then
      record_owned add plugins "$plugin" add skillFiles "$(skill_names "$VERIFIED/$plugin")"
      skills_ok="${skills_ok:+$skills_ok }$plugin"
    else
      record_failure "Other agents skill files ($plugin): npx --yes $SKILLS_CLI add $VERIFIED/$plugin --global --agent $SKILLS_AGENT --skill '*' --yes"
    fi
  done
  if [ "$skills_ok" = "$SELECTED" ]; then
    say "Other agents: skill files copied. They drop the plugin prefix: hope:intent is intent."
    record_success "Other agents: skill files copied ($SELECTED)"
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

opencode_specs() {
  cat "${XDG_CONFIG_HOME:-$HOME/.config}"/opencode/opencode.json* 2>/dev/null |
    sed -n "s|.*\"\(github:$MARKETPLACE_SOURCE\(#[^\"]*\)\{0,1\}\)\".*|\1|p"
}

# opencode loads the whole repo as one plugin, each skill under its plugin's
# name, so --plugins cannot narrow it. Its spec names the pinned commit, so it
# moves only when this script runs again, and the spec of an earlier run goes.
install_opencode_plugin() {
  spec="github:$MARKETPLACE_SOURCE#$MARKETPLACE_REF"
  if ! try_run opencode plugin add "$spec"; then
    record_failure "opencode plugin install: opencode plugin add $spec"
    return 1
  fi
  record_owned set opencode/spec "$spec"
  for older in $(opencode_specs); do
    [ "$older" = "$spec" ] || try_run opencode plugin remove "$older" ||
      record_failure "opencode older plugin: opencode plugin remove $older"
  done
  say "opencode: every moo.md plugin installed, as one. Restart open sessions."
  record_success "opencode: every moo.md plugin installed"
}

# The hooks agy and Codex run are TypeScript, which Node runs unbuilt from
# 22.18 and 23.6. Older ones skip the hooks; the skills still work.
warn_about_node_for_hooks() {
  version=$(node -v 2>/dev/null || :)
  printf '%s\n' "${version:-v0.0}" |
    awk -F '[v.]' '{ exit !($2 > 23 || ($2 == 23 && $3 >= 6) || ($2 == 22 && $3 >= 18)) }' ||
    printf 'moo.md install warning: Node.js %s: the hooks in Antigravity and Codex need 22.18 or later, or 23.6 or later, and stay off without it.\n' "${version:-not found}" >&2
}

# Runs a CLI's remove command. What is already gone counts as removed.
remove_owned() {
  removed=$("$@" </dev/null 2>&1) && return 0
  case "$removed" in
    *"is not installed"* | *"not found in installed plugins"* | *"' not found"* | *"is not configured"*) return 0 ;;
  esac
  say "$removed"
  record_failure "$*"
}

can_uninstall_with() {
  has_command "$1" && return 0
  record_failure "$2: $1 is not on PATH to remove it"
  return 1
}

uninstall_claude_code() {
  settings="$(claude_config_dir)/settings.json"
  if [ "$(owned claude/setOutputStyle)" = true ] && [ -f "$settings" ]; then
    json_edit "$settings" unset outputStyle "$OUTPUT_STYLE" ||
      record_failure "Claude Code settings: could not remove the output style from $settings"
  fi
  plugins=$(owned claude/plugins)
  [ -n "$plugins" ] || [ "$(owned claude/setMarketplacePin)" = true ] || return 0
  can_uninstall_with claude "Claude Code plugins" || return 0
  for plugin in $plugins; do
    remove_owned claude plugin uninstall "$plugin@$MARKETPLACE_NAME" --scope user
  done
  if grep -Fqs "@$MARKETPLACE_NAME\"" "$settings"; then
    say "Claude Code: marketplace $MARKETPLACE_NAME kept, since a plugin this script did not install comes from it."
    return 0
  fi
  remove_owned claude plugin marketplace remove "$MARKETPLACE_NAME"
}

uninstall_agy_plugins() {
  hidden="$AGY_CONFIG/skills.json"
  if [ -f "$hidden" ]; then
    json_edit "$hidden" drop exclude "$(owned agy/excludedSkills)" ||
      record_failure "Antigravity: could not remove the hidden skill names from $hidden"
    [ "$(cat "$hidden")" != "{}" ] || rm -f "$hidden"
  fi
  plugins=$(owned agy/plugins)
  [ -n "$plugins" ] && can_uninstall_with agy "Antigravity plugins" || return 0
  for plugin in $plugins; do
    remove_owned agy plugin uninstall "$plugin"
  done
}

codex_config_without_skill_descriptions() {
  awk '
    function print_blanks() { for (; blanks > 0; blanks--) print "" }
    $0 == "" { blanks++; next }
    header != "" && /^\[/ { header = ""; if (blanks > 0) blanks-- }
    $0 == "[features]" { header = $0; next }
    header != "" && /^omit_skill_descriptions *= *false/ { next }
    header != "" { print_blanks(); print header; header = "" }
    { print_blanks(); print }
    END { if (header != "" && blanks > 0) blanks--; print_blanks() }
  ' "$1"
}

restore_codex_config() {
  config="$(codex_home)/config.toml"
  [ -f "$config" ] || return 0
  kept=$(codex_config_without_skills "$(owned codex/disabledSkillPaths)" "$config") &&
    write_atomic "$config" "$kept" || return 1
  [ "$(owned codex/setSkillDescriptions)" = true ] || return 0
  kept=$(codex_config_without_skill_descriptions "$config") && write_atomic "$config" "$kept"
}

uninstall_codex_plugins() {
  reader="$(codex_home)/agents/fresh-reader.toml"
  if [ -f "$reader" ] && [ "$(sha256_of "$reader")" = "$(owned codex/copiedFreshReaderSha256)" ]; then
    rm -f "$reader"
    rmdir "$(dirname "$reader")" 2>/dev/null || :
  fi
  plugins=$(owned codex/plugins)
  if [ -n "$plugins" ] && can_uninstall_with codex "Codex plugins"; then
    for plugin in $plugins; do
      remove_owned codex plugin remove "$plugin@$CODEX_MARKETPLACE_NAME"
    done
    grep -Fqs "@$CODEX_MARKETPLACE_NAME\"]" "$(codex_home)/config.toml" ||
      remove_owned codex plugin marketplace remove "$CODEX_MARKETPLACE_NAME"
  fi
  restore_codex_config ||
    record_failure "Codex settings: could not remove moo.md's entries from $(codex_home)/config.toml"
}

uninstall_opencode_plugin() {
  spec=$(owned opencode/spec)
  [ -n "$spec" ] && can_uninstall_with opencode "opencode plugin" || return 0
  remove_owned opencode plugin remove "$spec"
}

uninstall_other_agents() {
  names=$(owned skillFiles)
  [ -n "$names" ] && can_uninstall_with npx "Skill files" || return 0
  remove_owned npx --yes "$SKILLS_CLI" remove $names --global --agent "$SKILLS_AGENT" --yes
  for name in $names; do
    [ ! -d "$HOME/.agents/skills/$name" ] ||
      say "Other agents: $HOME/.agents/skills/$name kept, since another agent still links to it."
  done
}

uninstall_moo() {
  if [ ! -f "$MANIFEST" ]; then
    say "moo.md: nothing to uninstall, no record at $MANIFEST. If an earlier installer put it here, run the install once, then --uninstall."
    return 0
  fi
  owned version >/dev/null || die "could not read $MANIFEST (it needs node or jq)"
  uninstall_claude_code
  uninstall_agy_plugins
  uninstall_other_agents
  uninstall_opencode_plugin
  uninstall_codex_plugins
  if [ -z "$FAILED" ]; then
    rm -f "$MANIFEST"
    rmdir "$(dirname "$MANIFEST")" 2>/dev/null || :
    say "moo.md uninstalled. Restart open sessions."
  fi
}

install_moo() {
  keep_installed_plugins
  record_earlier_install
  VERIFIED=$(mktemp -d)
  trap 'rm -rf "$VERIFIED"' EXIT
  if ! has_claude_code && ! has_agy && ! has_opencode && ! has_codex && ! has_other_agent; then
    die "found no Claude Code, no agy, no opencode, no codex and none of: $OTHER_AGENT_HOMES (under $HOME). For any other agent: npx $SKILLS_CLI add $MARKETPLACE_SOURCE"
  fi
  if has_agy || has_codex; then
    warn_about_node_for_hooks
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
}

main() {
  parse_args "$@"
  if [ "$ACTION" = uninstall ]; then uninstall_moo; else install_moo; fi
  if [ -n "$FAILED" ]; then
    printf '\nmoo.md %s finished with errors:\n' "${ACTION:-install}" >&2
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
