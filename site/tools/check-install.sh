#!/bin/sh
# Clean-room check of the install page's one line.
#
# Reads the line from src/install.ts, where every page that shows it takes it
# from, waits until its URL serves this checkout's public/install.sh, so a
# push is checked after roundup.sh picks it up from main, runs the line in an empty home that
# holds Claude Code and one other agent, and passes only when:
# - First run + re-run (after dropping the marketplace's settings entry) +
#   older-ref re-run (when moo.md is already registered at an older pinned SHA)
#   all exit 0 with plugins enabled, output style set, every
#   plugin skill copied to .agents only, and (when agy is installed) agy
#   plugins enabled and file copies hidden in skills.json. The marketplace
#   ends pinned at the installer's MARKETPLACE_REF.
# - A marketplace an older Claude CLI holds at another commit, whose
#   `marketplace add` refuses the different source, is removed and added again
#   at the pinned commit, then the plugins install and the settings entry
#   holds the pinned ref.
# - Every plugin installs from its release archive only when the archive's
#   sha256 matches the pin: a swapped archive installs nothing and fails the run.
# - Each pinned release archive, read from the PINS block of install.sh, is
#   published, matches its pin and carries a build attestation.
# - A Codex marketplace held at another ref, which `marketplace add` refuses,
#   is removed and added again at the pinned ref.
# - Non-blocking step failures (fatal Claude marketplace failure or a single
#   plugin failure) report cleanly, skip only dependent steps, and continue with
#   remaining independent steps.
# - --uninstall leaves the user's files as they were before the install, keeps
#   what the user changed since, and can run again after a failure.
# - --plugins installs only the named plugins and hope.
#
# Usage: check-install.sh [url | --stubs]
# A URL, such as http://localhost:4321/moo.md/install.sh, replaces the line's
# script URL so the line runs against a local build before it is deployed.
# --stubs runs only the checks against stand-in CLIs, with no network.
set -eu

SOURCE="$(dirname "$0")/../src/install.ts"
CHECKOUT_SCRIPT="$(dirname "$0")/../public/install.sh"
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
RELEASE_URL="https://github.com/saadshahd/moo.md/releases/download"
DEPLOY_POLL_SECONDS=15
DEPLOY_TIMEOUT_SECONDS=900
script_value() {
  sed -n "s/^$1=\"\(.*\)\"$/\1/p" "$CHECKOUT_SCRIPT"
}
MARKETPLACE_SOURCE=$(script_value MARKETPLACE_SOURCE)
MARKETPLACE_REF=$(script_value MARKETPLACE_REF)
SKILLS_CLI=$(script_value SKILLS_CLI)
MARKETPLACE_NAME=$(script_value MARKETPLACE_NAME)
CODEX_MARKETPLACE_NAME=$(script_value CODEX_MARKETPLACE_NAME)
CORE_PACK=$(script_value CORE_PACK)
OUTPUT_STYLE=$(script_value OUTPUT_STYLE)
OTHER_AGENT_HOME=".codex"
PINNED_REF="57a9814c1b07c2248c2a30967e3cfef8b5c9a70e"

fail() {
  printf 'install check failed: %s\n' "$*" >&2
  exit 1
}

page_line() {
  sed -n 's/.*"\(curl [^"]* | sh\)".*/\1/p' "$SOURCE"
}

settings_written() {
  jq -e --arg style "$OUTPUT_STYLE" --arg name "$MARKETPLACE_NAME" --arg ref "$MARKETPLACE_REF" \
    '.outputStyle == $style and .extraKnownMarketplaces[$name].source.ref == $ref' \
    "$1/.claude/settings.json" >/dev/null
}

summary_has_sections() {
  for section in Succeeded Skipped Failed; do
    grep -Fq "$section:" "$1" || fail "install summary has no $section section"
  done
}

trace_stub() {
  cat >"$1/$3" <<EOF
#!/bin/sh
printf '$3 %s\n' "\$*" >>"$2"
exit 0
EOF
  chmod +x "$1/$3"
}

agy_hides() {
  jq -e --arg name "$2" '.exclude | index($name) != null' "$1/.gemini/config/skills.json" >/dev/null
}

in_room() {
  env -i HOME="$room" PATH="$PATH" "$@"
}

drop_marketplace_entry() {
  settings="$room/.claude/settings.json"
  jq --arg name "$MARKETPLACE_NAME" 'del(.extraKnownMarketplaces[$name])' "$settings" >"$settings.tmp"
  mv "$settings.tmp" "$settings"
}

pin_marketplace_ref() {
  known="$room/.claude/plugins/known_marketplaces.json"
  settings="$room/.claude/settings.json"
  jq --arg name "$MARKETPLACE_NAME" --arg ref "$PINNED_REF" \
    '.[$name].source.ref = $ref' "$known" >"$known.tmp"
  mv "$known.tmp" "$known"
  jq --arg name "$MARKETPLACE_NAME" --arg ref "$PINNED_REF" \
    'if .extraKnownMarketplaces[$name].source then .extraKnownMarketplaces[$name].source.ref = $ref else . end' \
    "$settings" >"$settings.tmp"
  mv "$settings.tmp" "$settings"
}

installed_plugins() {
  in_room claude plugin list --json
}

script_url() {
  printf '%s\n' "$1" | sed -n 's|.* \(https\{0,1\}://[^ ]*\) .*|\1|p'
}

origin_serves_checkout_script() {
  curl -fsL "$1" | cmp -s - "$CHECKOUT_SCRIPT"
}

wait_until() {
  description=$1
  shift
  waited=0
  until "$@"; do
    [ "$waited" -lt "$DEPLOY_TIMEOUT_SECONDS" ] ||
      fail "still waiting for $description after ${DEPLOY_TIMEOUT_SECONDS}s"
    printf 'install check: waiting for %s (%ss)\n' "$description" "$waited"
    sleep "$DEPLOY_POLL_SECONDS"
    waited=$((waited + DEPLOY_POLL_SECONDS))
  done
}

pins() {
  sed -n '/^PINS="/,/"$/p' "$CHECKOUT_SCRIPT" | sed 's/^PINS="//; s/"$//'
}

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1
}

release_archive_url() {
  printf '%s/%s@%s/%s-%s.tar' "$RELEASE_URL" "$1" "$2" "$1" "$2"
}

release_published() {
  curl -fsIL -o /dev/null "$(release_archive_url "$1" "$2")"
}

wait_for_releases() {
  pins | while read -r plugin version digest commit; do
    wait_until "release $plugin@$version" release_published "$plugin" "$version"
  done
}

# Each published archive must match its pin and carry a build attestation
# from this repo's workflow, the one proof that GitHub, not a copy of the file,
# built it.
verify_releases() {
  pins | while read -r plugin version digest commit; do
    archive="$work/verify-$plugin-$version.tar"
    curl -fsSL "$(release_archive_url "$plugin" "$version")" -o "$archive"
    [ "$(sha256_of "$archive")" = "$digest" ] ||
      fail "the published $plugin@$version archive does not match its pinned sha256"
    gh attestation verify "$archive" --repo "$MARKETPLACE_SOURCE" >/dev/null ||
      fail "the published $plugin@$version archive has no attestation from $MARKETPLACE_SOURCE"
  done
}

stage_releases() {
  pins | while read -r plugin version digest commit; do
    mkdir -p "$1/$plugin@$version"
    sh "$ROOT/site/tools/plugin-archive.sh" "$plugin" "$commit" >"$1/$plugin@$version/$plugin-$version.tar"
  done
}

verify_clean_room_state() {
  plugins=$(installed_plugins)
  for plugin in $CORE_PACK; do
    id="$plugin@$MARKETPLACE_NAME"
    printf '%s\n' "$plugins" | jq -e --arg id "$id" 'any(.[]; .id == $id and .enabled)' >/dev/null ||
      fail "$id is not enabled"
    install_path=$(printf '%s\n' "$plugins" | jq -r --arg id "$id" '.[] | select(.id == $id) | .installPath')
    for skill in "$install_path"/skills/*/SKILL.md; do
      copy="$room/.agents/skills/$(basename "$(dirname "$skill")")/SKILL.md"
      [ -f "$copy" ] || fail "no file copy of $id skill at $copy"
    done
  done

  settings_written "$room" || fail "outputStyle is not $OUTPUT_STYLE, or $MARKETPLACE_NAME is not pinned at $MARKETPLACE_REF"

  [ ! -e "$room/.claude/skills" ] || fail "skill files landed in Claude's folder: $room/.claude/skills"

  if command -v agy >/dev/null 2>&1; then
    agy_plugins=$(in_room agy plugin list)
    for plugin in $CORE_PACK; do
      printf '%s\n' "$agy_plugins" | grep -q "^- $plugin (enabled" || fail "agy has no enabled $plugin"
      for skill in "$room/.gemini/config/plugins/$plugin"/skills/*/SKILL.md; do
        name=$(basename "$(dirname "$skill")")
        agy_hides "$room" "$name" || fail "agy's skills.json does not hide the file copy of $plugin skill $name"
      done
    done
  fi
}

check_pinned_marketplace_readded() {
  sim_dir="$1"
  script_file="$2"
  mock_bin="$sim_dir/bin"
  mock_home="$sim_dir/home"
  trace="$sim_dir/trace.log"
  mkdir -p "$mock_bin" "$mock_home/.claude/plugins"

  cat >"$mock_home/.claude/plugins/known_marketplaces.json" <<EOF
{
  "$MARKETPLACE_NAME": {
    "source": {
      "source": "github",
      "repo": "$MARKETPLACE_SOURCE",
      "ref": "$PINNED_REF"
    }
  }
}
EOF

  cat >"$mock_bin/claude" <<EOF
#!/bin/sh
printf 'claude %s\n' "\$*" >>"$trace"
case "\$*" in
  *"--marketplace"*)
    printf 'unexpected --marketplace flag: %s\n' "\$*" >&2
    exit 99
    ;;
  "plugin marketplace add "*)
    [ -f "$sim_dir/removed" ] && exit 0
    printf '✘ Failed to add marketplace: Marketplace "%s" is already added from a different source (github:$MARKETPLACE_SOURCE@%s).\n' "$MARKETPLACE_NAME" "$PINNED_REF" >&2
    exit 1
    ;;
  "plugin marketplace remove $MARKETPLACE_NAME")
    : >"$sim_dir/removed"
    exit 0
    ;;
  "plugin marketplace update $MARKETPLACE_NAME"|"plugin install "*| "plugin update "*)
    exit 0
    ;;
esac
exit 1
EOF
  trace_stub "$mock_bin" "$trace" agy
  trace_stub "$mock_bin" "$trace" npx
  chmod +x "$mock_bin/claude"

  printf '{"extraKnownMarketplaces":{"%s":{"source":{"source":"github","repo":"%s","sha":"%s"}}}}\n' \
    "$MARKETPLACE_NAME" "$MARKETPLACE_SOURCE" "$PINNED_REF" >"$mock_home/.claude/settings.json"

  printf 'install check, pinned marketplace re-added\n'
  env -i HOME="$mock_home" PATH="$mock_bin:$TOOLS" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" ||
    fail "pinned marketplace re-add exited with an error"

  grep -Fq "claude plugin marketplace remove $MARKETPLACE_NAME" "$trace" ||
    fail "the refused add did not remove the pinned marketplace"
  jq -e --arg name "$MARKETPLACE_NAME" --arg repo "$MARKETPLACE_SOURCE" --arg ref "$MARKETPLACE_REF" \
    '.extraKnownMarketplaces[$name].source == {source: "github", repo: $repo, ref: $ref}' \
    "$mock_home/.claude/settings.json" >/dev/null ||
    fail "settings do not pin $MARKETPLACE_NAME at $MARKETPLACE_REF after the re-add"

  grep -Fq "claude plugin marketplace update $MARKETPLACE_NAME" "$trace" ||
    fail "re-add did not run marketplace update"
  for plugin in $CORE_PACK; do
    grep -Fq "claude plugin install $plugin@$MARKETPLACE_NAME --scope user" "$trace" ||
      fail "re-add did not install $plugin@$MARKETPLACE_NAME"
    grep -Fq "claude plugin update $plugin@$MARKETPLACE_NAME" "$trace" ||
      fail "re-add did not update $plugin@$MARKETPLACE_NAME"
  done
  settings_written "$mock_home" || fail "re-add did not set outputStyle or the pinned ref"
}

check_codex_marketplace_readded() {
  sim_dir="$1"
  script_file="$2"
  mock_bin="$sim_dir/bin"
  mock_home="$sim_dir/home"
  trace="$sim_dir/trace.log"
  installed="$sim_dir/installed"
  mkdir -p "$mock_bin" "$mock_home/$OTHER_AGENT_HOME" "$installed/codex/agents"
  : >"$installed/codex/agents/fresh-reader.toml"

  cat >"$mock_bin/codex" <<EOF
#!/bin/sh
printf 'codex %s\n' "\$*" >>"$trace"
case "\$*" in
  "plugin marketplace add "*)
    [ -f "$sim_dir/removed" ] && exit 0
    printf "Error: marketplace '$CODEX_MARKETPLACE_NAME' is already added from a different source; remove it before adding this source\n" >&2
    exit 1
    ;;
  "plugin marketplace remove $CODEX_MARKETPLACE_NAME")
    : >"$sim_dir/removed"
    exit 0
    ;;
  "plugin add "*)
    printf '{"installedPath": "$installed"}\n'
    exit 0
    ;;
  "plugin marketplace upgrade $CODEX_MARKETPLACE_NAME"|"features disable omit_skill_descriptions")
    exit 0
    ;;
esac
exit 1
EOF
  chmod +x "$mock_bin/codex"
  for other in claude agy opencode npx; do
    trace_stub "$mock_bin" "$trace" "$other"
  done

  printf 'install check, Codex marketplace re-added\n'
  env -i HOME="$mock_home" PATH="$mock_bin:$TOOLS" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" ||
    fail "Codex marketplace re-add exited with an error"

  grep -Fq "codex plugin marketplace remove $CODEX_MARKETPLACE_NAME" "$trace" ||
    fail "the refused Codex add did not remove the marketplace"
  [ "$(grep -Fc "codex plugin marketplace add $MARKETPLACE_SOURCE --ref $MARKETPLACE_REF" "$trace")" -eq 2 ] ||
    fail "Codex marketplace was not added again at $MARKETPLACE_REF after the remove"
  for plugin in $CORE_PACK; do
    grep -Fq "codex plugin add $plugin@$CODEX_MARKETPLACE_NAME --json" "$trace" ||
      fail "re-add did not install $plugin@$CODEX_MARKETPLACE_NAME in Codex"
  done
}

check_nonblocking_claude_marketplace_failure() {
  sim_dir="$1"
  script_file="$2"
  mock_bin="$sim_dir/bin"
  mock_home="$sim_dir/home"
  trace="$sim_dir/trace.log"
  out="$sim_dir/output.log"
  mkdir -p "$mock_bin" "$mock_home/$OTHER_AGENT_HOME"

  cat >"$mock_bin/claude" <<EOF
#!/bin/sh
printf 'claude %s\n' "\$*" >>"$trace"
case "\$*" in
  "plugin marketplace list --json")
    printf '[]\n'
    exit 0
    ;;
  "plugin marketplace add "*)
    printf '✘ Failed to add marketplace: simulated network failure\n' >&2
    exit 1
    ;;
esac
exit 1
EOF
  cat >"$mock_bin/agy" <<EOF
#!/bin/sh
printf 'agy %s\n' "\$*" >>"$trace"
plugin=\$(basename "\$3")
mkdir -p "\$HOME/.gemini/config/plugins/\$plugin/skills/sample-\$plugin"
: >"\$HOME/.gemini/config/plugins/\$plugin/skills/sample-\$plugin/SKILL.md"
exit 0
EOF
  trace_stub "$mock_bin" "$trace" npx
  chmod +x "$mock_bin/claude" "$mock_bin/agy"

  printf 'install check, non-blocking Claude marketplace failure\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$TOOLS" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when Claude marketplace add fails"

  if grep -Fq "claude plugin install" "$trace"; then
    fail "dependent Claude plugin installs ran after marketplace failure"
  fi
  if grep -Fq "claude plugin marketplace update" "$trace"; then
    fail "dependent Claude marketplace update ran after marketplace failure"
  fi
  if grep -Fq "claude plugin marketplace remove" "$trace"; then
    fail "a failed add for another reason removed the marketplace"
  fi
  for plugin in $CORE_PACK; do
    grep -Eq "^agy plugin install .*/$plugin$" "$trace" ||
      fail "agy install did not continue for $plugin after Claude failure"
    grep -Eq "^npx --yes $SKILLS_CLI add .*/$plugin " "$trace" ||
      fail "other-agent skill copy did not continue for $plugin after Claude failure"
    agy_hides "$mock_home" "sample-$plugin" ||
      fail "agy skills.json did not exclude sample-$plugin after Claude failure"
  done
  summary_has_sections "$out"
}

check_tampered_release_installs_nothing() {
  sim_dir="$1"
  script_file="$2"
  mock_bin="$sim_dir/bin"
  mock_home="$sim_dir/home"
  trace="$sim_dir/trace.log"
  out="$sim_dir/output.log"
  tampered="$sim_dir/releases"
  mkdir -p "$mock_bin" "$mock_home/$OTHER_AGENT_HOME"
  cp -R "$STAGED" "$tampered"
  read -r plugin version _ <<EOF
$(pins)
EOF
  printf 'x' >>"$tampered/$plugin@$version/$plugin-$version.tar"
  trace_stub "$mock_bin" "$trace" agy
  trace_stub "$mock_bin" "$trace" npx

  printf 'install check, tampered release archive\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$TOOLS" MOO_RELEASE_URL="file://$tampered" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when an archive does not match its pin"
  grep -Fq "$plugin $version release archive does not match its pinned sha256" "$out" ||
    fail "the mismatch for $plugin was not reported"
  if grep -Eq "^(agy plugin install|npx .* add) .*/$plugin( |$)" "$trace"; then
    fail "$plugin was installed from an archive that does not match its pin"
  fi
  grep -Eq "^agy plugin install .*/$(pins | sed -n 2p | cut -d' ' -f1)$" "$trace" ||
    fail "the other plugins were not installed after $plugin failed its pin"
}

check_nonblocking_single_plugin_failure() {
  sim_dir="$1"
  script_file="$2"
  mock_bin="$sim_dir/bin"
  mock_home="$sim_dir/home"
  trace="$sim_dir/trace.log"
  out="$sim_dir/output.log"
  mkdir -p "$mock_bin" "$mock_home/.claude/plugins"

  cat >"$mock_home/.claude/plugins/known_marketplaces.json" <<EOF
{
  "$MARKETPLACE_NAME": {
    "source": {
      "source": "github",
      "repo": "$MARKETPLACE_SOURCE"
    }
  }
}
EOF
  printf '{}\n' >"$mock_home/.claude/settings.json"

  cat >"$mock_bin/claude" <<EOF
#!/bin/sh
printf 'claude %s\n' "\$*" >>"$trace"
case "\$*" in
  "plugin install hope@$MARKETPLACE_NAME"*)
    printf '✘ Simulated failure installing hope\n' >&2
    exit 1
    ;;
  "plugin marketplace add "*|"plugin marketplace update $MARKETPLACE_NAME"|"plugin install "*|"plugin update "*)
    exit 0
    ;;
esac
exit 1
EOF
  trace_stub "$mock_bin" "$trace" agy
  trace_stub "$mock_bin" "$trace" npx
  chmod +x "$mock_bin/claude"

  printf 'install check, non-blocking single-plugin failure\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$TOOLS" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when hope install fails"

  if grep -Fq "claude plugin update hope@$MARKETPLACE_NAME" "$trace"; then
    fail "dependent hope update ran after hope install failed"
  fi
  for plugin in ${CORE_PACK#hope }; do
    grep -Fq "claude plugin install $plugin@$MARKETPLACE_NAME --scope user" "$trace" ||
      fail "independent plugin $plugin was not installed after hope failed"
    grep -Fq "claude plugin update $plugin@$MARKETPLACE_NAME" "$trace" ||
      fail "independent plugin $plugin was not updated after hope failed"
  done
  settings_written "$mock_home" || fail "settings outputStyle or pinned ref was not written after single-plugin failure"
  summary_has_sections "$out"
}

# A PATH folder holding only the commands install.sh uses, minus the named ones,
# so no stand-in run reaches a CLI installed on this machine.
link_tools() {
  mkdir -p "$1"
  for tool in sh awk basename cat cp curl cut date dirname grep head jq ln mkdir mktemp mv \
    node readlink rm rmdir sed sha256sum shasum sort tar tr; do
    [ "$tool" = "${2:-}" ] || ! found=$(command -v "$tool") || ln -s "$found" "$1/$tool"
  done
}

# Sets up a home where all five CLIs are one stand-in that keeps the files the
# real ones keep, beside settings the user already had.
make_home() {
  sim_dir="$1"
  mock_bin="$sim_dir/bin"
  mock_home="$sim_dir/home"
  trace="$sim_dir/trace.log"
  out="$sim_dir/output.log"
  sim_tools="$TOOLS"
  mkdir -p "$mock_bin" "$mock_home/.claude" "$mock_home/.codex" "$mock_home/.gemini/config" \
    "$mock_home/.config/opencode" "$mock_home/.agents/skills/user-skill" "$mock_home/dotfiles"
  {
    printf '#!/bin/sh\nPATH="%s"\nsim_dir="%s"\nunpacked="%s"\n' "$TOOLS" "$sim_dir" "$UNPACKED"
    cat <<'EOF'
edit() {
  jq --arg value "$3" "$2" "$1" >"$1.new" && mv "$1.new" "$1"
}
call="$(basename "$0") $*"
printf '%s\n' "$call" >>"$sim_dir/trace.log"
if [ -f "$sim_dir/refused" ] && [ "$call" = "$(cat "$sim_dir/refused")" ]; then
  printf 'simulated failure\n' >&2
  exit 1
fi
skills="$HOME/.agents/skills"
agy_plugins="$HOME/.gemini/config/plugins"
opencode_config="$HOME/.config/opencode/opencode.json"
case "$call" in
  "claude plugin marketplace remove "*)
    edit "$HOME/.claude/settings.json" 'del(.extraKnownMarketplaces[$value])' "$4"
    ;;
  "agy plugin install "*)
    mkdir -p "$agy_plugins"
    cp -R "$3" "$agy_plugins/"
    ;;
  "agy plugin uninstall "*)
    if [ ! -d "$agy_plugins/$3" ]; then
      printf 'Error: error uninstalling plugin: plugin "%s" is not installed\n' "$3" >&2
      exit 1
    fi
    rm -r "$agy_plugins/$3"
    ;;
  "npx --yes skills@"*" add "*)
    for skill in "$4"/skills/*/SKILL.md; do cp -R "$(dirname "$skill")" "$skills/"; done
    ;;
  "npx --yes skills@"*" remove "*)
    shift 3
    while [ "$1" != --global ]; do
      rm -r "${skills:?}/$1"
      shift
    done
    ;;
  "codex plugin add "*) printf '{"installedPath": "%s"}\n' "$unpacked/${3%@*}" ;;
  "codex plugin remove "*)
    config=$(sed "/^\[plugins\.\"$3\"\]$/,/^enabled/d" "$HOME/.codex/config.toml")
    printf '%s\n' "$config" >"$HOME/.codex/config.toml"
    ;;
  "codex features disable "*) printf '\n[features]\n%s = false\n' "$3" >>"$HOME/.codex/config.toml" ;;
  "opencode plugin add "*) edit "$opencode_config" '.plugins |= . - [$value] + [$value]' "$3" ;;
  "opencode plugin remove "*) edit "$opencode_config" '.plugins -= [$value]' "$3" ;;
esac
EOF
  } >"$mock_bin/claude"
  chmod +x "$mock_bin/claude"
  for cli in agy codex opencode npx; do ln -s claude "$mock_bin/$cli"; done

  jq -n '{theme: "dark", extraKnownMarketplaces: {other: {source: {source: "github", repo: "acme/other"}}}}' \
    >"$mock_home/.claude/settings.json"
  jq -n '{exclude: ["user-hidden"]}' >"$mock_home/.gemini/config/skills.json"
  jq -n '{plugins: ["other-plugin"]}' >"$mock_home/.config/opencode/opencode.json"
  : >"$mock_home/.agents/skills/user-skill/SKILL.md"
  cat >"$mock_home/dotfiles/config.toml" <<'EOF'
model = "gpt-5"

[[skills.config]]
path = "/home/user/my-skill/SKILL.md"
enabled = false

[tui]
notifications = true
EOF
  chmod 600 "$mock_home/dotfiles/config.toml"
  ln -s ../dotfiles/config.toml "$mock_home/.codex/config.toml"
}

run_installer() {
  env -i HOME="$mock_home" PATH="$mock_bin:$sim_tools" MOO_RELEASE_URL="file://$STAGED" \
    sh "$script_file" "$@" >"$out" 2>&1
}

home_files() {
  (cd "$mock_home" && find . -type f -exec cksum {} + | sort)
}

manifest() {
  jq -e --arg ref "$MARKETPLACE_REF" "$1" "$mock_home/.local/state/moo.md/installed.json" >/dev/null
}

check_uninstall_restores_home() {
  script_file="$2"
  make_home "$1"
  link_tools "$1/tools" "$3"
  sim_tools="$1/tools"
  printf 'install check, uninstall restores the home, without %s\n' "$3"
  before=$(home_files)

  run_installer --plugins all || fail "install exited with an error: $(cat "$out")"
  after_install=$(home_files)
  manifest '(.plugins | length) == 7 and .version == 1 and .ref == $ref and (.installedAt | length) == 20
    and .claude == {plugins: .plugins, setOutputStyle: true, setMarketplacePin: true}
    and .agy.plugins == .plugins and (.agy.excludedSkills | index("intent")) != null
    and .codex.plugins == .plugins and (.codex.copiedFreshReaderSha256 | length) == 64
    and (.codex.disabledSkillPaths | length) == (.skillFiles | length)
    and (.opencode.spec | endswith($ref)) and (.skillFiles | index("intent")) != null' ||
    fail "the install record is wrong: $(cat "$mock_home/.local/state/moo.md/installed.json")"
  settings_written "$mock_home" || fail "install did not set the output style or the pinned ref"
  agy_hides "$mock_home" intent || fail "install did not hide intent from agy"
  config="$mock_home/.codex/config.toml"
  sed -n '/^# moo.md:begin$/,/^# moo.md:end$/p' "$config" |
    grep -Fq "path = \"$mock_home/.agents/skills/intent/SKILL.md\"" ||
    fail "install did not hide the intent file copy between the markers in Codex's config"
  [ -L "$config" ] || fail "install replaced the user's symlink to Codex's config"
  [ -n "$(find "$mock_home/dotfiles/config.toml" -perm 600)" ] || fail "install changed the mode of Codex's config"

  run_installer || fail "re-run exited with an error: $(cat "$out")"
  [ "$(home_files | grep -v installed.json)" = "$(printf '%s\n' "$after_install" | grep -v installed.json)" ] ||
    fail "a re-run changed files the first run wrote"

  run_installer --uninstall || fail "uninstall exited with an error: $(cat "$out")"
  [ "$(home_files)" = "$before" ] || {
    printf '%s\n' "$before" >"$1/before"
    home_files | diff "$1/before" - >&2 || :
    fail "uninstall did not leave the home as it was"
  }
  run_installer --uninstall || fail "a second uninstall exited with an error"
}

check_uninstall_keeps_user_changes_and_retries() {
  script_file="$2"
  make_home "$1"
  printf 'install check, uninstall keeps user changes and retries\n'
  run_installer --plugins hope,hold || fail "install exited with an error: $(cat "$out")"
  settings="$mock_home/.claude/settings.json"
  jq '.outputStyle = "mine" | .enabledPlugins = {"hunch@moo.md": true}' "$settings" >"$settings.new"
  mv "$settings.new" "$settings"
  printf 'edited\n' >"$mock_home/.codex/agents/fresh-reader.toml"
  printf '\n[mcp_servers.mine]\ncommand = "mine"\n' >"$1/user-table"
  sed "/^# moo.md:end$/{
r $1/user-table
d
}" "$mock_home/dotfiles/config.toml" >"$1/config"
  cat "$1/config" >"$mock_home/dotfiles/config.toml"
  printf '# moo.md:end\n' >>"$mock_home/dotfiles/config.toml"
  printf 'agy plugin uninstall hope' >"$1/refused"

  ! run_installer --uninstall || fail "uninstall hid a failed step"
  grep -Fq "agy plugin uninstall hope" "$out" || fail "uninstall did not name the failed step"
  manifest '.agy.plugins == ["hope", "hold"]' || fail "a failed uninstall dropped the install record"
  rm "$1/refused"
  run_installer --uninstall || fail "the retry exited with an error: $(cat "$out")"
  [ ! -e "$mock_home/.local/state/moo.md" ] || fail "the retry left the install record"
  jq -e '.outputStyle == "mine"' "$settings" >/dev/null || fail "uninstall removed the user's output style"
  ! grep -Fq "claude plugin marketplace remove" "$trace" ||
    fail "uninstall removed the marketplace another plugin comes from"
  grep -Fq edited "$mock_home/.codex/agents/fresh-reader.toml" || fail "uninstall removed the user's fresh-reader"
  grep -Fq 'command = "mine"' "$mock_home/.codex/config.toml" ||
    fail "uninstall removed a user's table from between the markers"
  ! grep -Eq 'moo.md|/intent/|omit_skill_descriptions|\[features\]' "$mock_home/.codex/config.toml" ||
    fail "uninstall left moo.md entries in Codex's config"
}

check_earlier_install_taken_over() {
  script_file="$2"
  make_home "$1"
  printf 'install check, earlier install without a record taken over\n'
  before=$(home_files)
  hidden="$mock_home/.agents/skills/intent/SKILL.md"
  {
    printf '[plugins."hope@%s"]\nenabled = true\n' "$CODEX_MARKETPLACE_NAME"
    printf '\n[[skills.config]]\npath = "%s"\nenabled = false\n' "$hidden"
    printf '\n[features]\nomit_skill_descriptions = false\n'
  } >>"$mock_home/dotfiles/config.toml"
  mkdir -p "$mock_home/.gemini/config/plugins"
  cp -R "$UNPACKED/hope" "$mock_home/.gemini/config/plugins/"
  mkdir "$mock_home/.gemini/config/plugins/hope/skills/no-skill"
  jq -n '{exclude: ["user-hidden", "no-skill"]}' >"$mock_home/.gemini/config/skills.json"
  opencode_config="$mock_home/.config/opencode/opencode.json"
  jq --arg spec "github:$MARKETPLACE_SOURCE" '.plugins += [$spec, $spec + "#old"]' "$opencode_config" >"$opencode_config.new"
  mv "$opencode_config.new" "$opencode_config"
  run_installer || fail "install exited with an error: $(cat "$out")"
  [ "$(grep -Fc "path = \"$hidden\"" "$mock_home/.codex/config.toml")" -eq 1 ] ||
    fail "the unmarked Codex entry was not moved between the markers"
  jq -e --arg spec "github:$MARKETPLACE_SOURCE#$MARKETPLACE_REF" '.plugins == ["other-plugin", $spec]' \
    "$opencode_config" >/dev/null || fail "opencode still loads an earlier moo.md"
  run_installer --uninstall || fail "uninstall exited with an error: $(cat "$out")"
  [ "$(home_files)" = "$before" ] || fail "uninstall left what the earlier install wrote"
}

check_plugins_selection() {
  script_file="$2"
  make_home "$1"
  printf 'install check, --plugins\n'
  before=$(home_files)
  for refused in "--plugins hope,nope" "--plugins" "--plugins hope --uninstall" "--nope"; do
    ! run_installer $refused || fail "$refused was accepted"
    [ "$(home_files)" = "$before" ] && [ ! -e "$trace" ] || fail "$refused changed something before it failed"
  done
  while IFS=: read -r option expected; do
    make_home "$1/pack${option#* }"
    run_installer $option || fail "${option:-no option} exited with an error: $(cat "$out")"
    manifest ".plugins == ($expected | split(\" \"))" || fail "${option:-no option} did not install just $expected"
  done <<EOF
:"hope hold structure"
--plugins core:"hope hold structure"
--plugins eng:"hope hold hunch structure sound"
--plugins ui:"hope hold structure design"
--plugins media:"hope hold craft structure"
--plugins all:"hope hold hunch craft structure design sound"
--plugins sound,ui:"hope hold structure design sound"
EOF
  make_home "$1/plugin"
  run_installer --plugins sound || fail "--plugins sound exited with an error: $(cat "$out")"
  grep -Fq "adding hope" "$out" || fail "--plugins sound did not say it adds hope"
  manifest '.plugins == ["hope", "sound"] and .claude.setOutputStyle == false' ||
    fail "--plugins sound did not record just hope and sound"
  ! grep -Eq '(hold|hunch|craft|structure|design)(@|$| )' "$trace" || fail "--plugins sound installed another plugin"
  jq -e 'has("outputStyle") | not' "$mock_home/.claude/settings.json" >/dev/null ||
    fail "--plugins sound set hold's output style"
}

check_earlier_plugins_kept() {
  script_file="$2"
  make_home "$1"
  printf 'install check, plugins of an earlier install without a record kept\n'
  settings="$mock_home/.claude/settings.json"
  jq '.enabledPlugins = {"theme@other": true, "hunch@moo.md": true}' "$settings" >"$settings.new"
  mv "$settings.new" "$settings"
  printf '\n[plugins."sound@moo-md"]\nenabled = true\n' >>"$mock_home/dotfiles/config.toml"
  mkdir -p "$mock_home/.gemini/config/plugins"
  cp -R "$UNPACKED/craft" "$mock_home/.gemini/config/plugins/"
  run_installer || fail "install exited with an error: $(cat "$out")"
  manifest '.plugins == ["hope", "hold", "hunch", "craft", "structure", "sound"]' ||
    fail "a run without --plugins dropped a plugin an earlier install added"
}

check_node_warning() {
  script_file="$2"
  make_home "$1"
  printf 'install check, Node version warning\n'
  while read -r version warns; do
    printf '#!/bin/sh\n[ "$1" != -v ] || { echo %s; exit; }\nexec "%s" "$@"\n' "$version" "$TOOLS/node" >"$mock_bin/node"
    chmod +x "$mock_bin/node"
    run_installer || fail "Node.js $version blocked the install: $(cat "$out")"
    [ "$(grep -c "Node.js $version: the hooks" "$out")" -eq "$warns" ] ||
      fail "Node.js $version: expected $warns warnings"
  done <<EOF
v20.11.0 1
v22.17.9 1
v22.18.0 0
v23.5.0 1
v23.6.0 0
v24.0.0 0
EOF
}

run_stub_checks() {
  UNPACKED="$work/unpacked"
  mkdir "$UNPACKED"
  for archive in "$STAGED"/*/*.tar; do tar -xf "$archive" -C "$UNPACKED"; done
  check_pinned_marketplace_readded "$work/sim-readd" "$1"
  check_codex_marketplace_readded "$work/sim-codex-readd" "$1"
  check_nonblocking_claude_marketplace_failure "$work/sim-claude-fail" "$1"
  check_tampered_release_installs_nothing "$work/sim-tampered" "$1"
  check_nonblocking_single_plugin_failure "$work/sim-plugin-fail" "$1"
  check_uninstall_restores_home "$work/sim-restore-node" "$1" jq
  check_uninstall_restores_home "$work/sim-restore-jq" "$1" node
  check_uninstall_keeps_user_changes_and_retries "$work/sim-user-changes" "$1"
  check_earlier_install_taken_over "$work/sim-earlier" "$1"
  check_plugins_selection "$work/sim-plugins" "$1"
  check_earlier_plugins_kept "$work/sim-kept" "$1"
  check_node_warning "$work/sim-node" "$1"
}

verify_clean_room_uninstalled() {
  [ ! -e "$room/.local/state/moo.md" ] || fail "--uninstall left the install record"
  jq -e --arg name "$MARKETPLACE_NAME" \
    '(has("outputStyle") | not) and ((.extraKnownMarketplaces // {}) | has($name) | not)' \
    "$room/.claude/settings.json" >/dev/null || fail "--uninstall left moo.md in settings.json"
  ! installed_plugins | grep -Fq "@$MARKETPLACE_NAME" || fail "--uninstall left a plugin in Claude Code"
  [ -z "$(find "$room/.agents/skills" -name SKILL.md 2>/dev/null)" ] || fail "--uninstall left skill files"
  if command -v agy >/dev/null 2>&1; then
    ! in_room agy plugin list | grep -q '^- ' || fail "--uninstall left a plugin in agy"
    [ ! -e "$room/.gemini/config/skills.json" ] || fail "--uninstall left agy's skills.json"
  fi
  if command -v codex >/dev/null 2>&1; then
    printf '%s\n' "$CODEX_USER_CONFIG" | cmp - "$room/.codex/config.toml" ||
      fail "--uninstall did not leave Codex's config as it was"
    [ ! -e "$room/.codex/agents" ] || fail "--uninstall left fresh-reader"
  fi
  if command -v opencode >/dev/null 2>&1; then
    ! grep -Fqs "$MARKETPLACE_SOURCE" "$room"/.config/opencode/opencode.json* || fail "--uninstall left the opencode plugin"
  fi
}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
STAGED="$work/releases"
TOOLS="$work/tools"
link_tools "$TOOLS"
if [ "${1:-}" = --stubs ]; then
  stage_releases "$STAGED"
  run_stub_checks "$CHECKOUT_SCRIPT"
  printf 'install check passed against stand-in CLIs\n'
  exit 0
fi

line=$(page_line)
[ "$(printf '%s\n' "$line" | grep -c .)" -eq 1 ] || fail "expected one install line in $SOURCE, found: $line"
if [ $# -gt 0 ]; then
  line=$(printf '%s\n' "$line" | sed "s|https://[^ ]*|$1|")
fi

url=$(script_url "$line")
[ -n "$url" ] || fail "no script url in the install line: $line"
wait_until "$url to serve this commit's $CHECKOUT_SCRIPT" origin_serves_checkout_script "$url"

wait_for_releases
verify_releases
stage_releases "$STAGED"
room="$work/room"
fetched_script="$work/install.sh"
curl -fsSL "$url" >"$fetched_script"
mkdir -p "$room/$OTHER_AGENT_HOME"
CODEX_USER_CONFIG='model = "gpt-5"'
printf '%s\n' "$CODEX_USER_CONFIG" >"$room/.codex/config.toml"

printf 'install check, first run: %s\n' "$line"
in_room sh -c "$line" || fail "the first run exited with an error"
drop_marketplace_entry

printf 'install check, re-run: %s\n' "$line"
in_room sh -c "$line" || fail "the re-run exited with an error"
verify_clean_room_state

pin_marketplace_ref
printf 'install check, older-ref re-run: %s\n' "$line"
in_room sh -c "$line" || fail "the older-ref re-run exited with an error"
verify_clean_room_state
jq -e --arg name "$MARKETPLACE_NAME" --arg ref "$MARKETPLACE_REF" '.[$name].source.ref == $ref' \
  "$room/.claude/plugins/known_marketplaces.json" >/dev/null ||
  fail "the older-ref re-run did not leave $MARKETPLACE_NAME at $MARKETPLACE_REF in known_marketplaces.json"
jq -e --arg name "$MARKETPLACE_NAME" --arg ref "$MARKETPLACE_REF" '.extraKnownMarketplaces[$name].source.ref == $ref' \
  "$room/.claude/settings.json" >/dev/null ||
  fail "the older-ref re-run did not leave $MARKETPLACE_NAME at $MARKETPLACE_REF in settings.json"

printf 'install check, uninstall: %s -s -- --uninstall\n' "$line"
in_room sh -c "$line -s -- --uninstall" || fail "the uninstall exited with an error"
verify_clean_room_uninstalled

run_stub_checks "$fetched_script"

printf 'install check passed: %s enabled, marketplace pinned, style %s, skill files in .agents only, older-ref re-run, uninstall, --plugins, release archives pinned and attested, and failure isolation verified\n' "$CORE_PACK" "$OUTPUT_STYLE"