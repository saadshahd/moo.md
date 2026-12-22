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
#
# Usage: check-install.sh [url]
# A URL, such as http://localhost:4321/moo.md/install.sh, replaces the line's
# script URL so the line runs against a local build before it is deployed.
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
PLUGINS=$(script_value PLUGINS)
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

  settings_written "$room" || fail "outputStyle is not $OUTPUT_STYLE, or $MARKETPLACE_NAME is not pinned at $MARKETPLACE_REF"

  [ ! -e "$room/.claude/skills" ] || fail "skill files landed in Claude's folder: $room/.claude/skills"

  if command -v agy >/dev/null 2>&1; then
    agy_plugins=$(in_room agy plugin list)
    for plugin in $PLUGINS; do
      printf '%s\n' "$agy_plugins" | grep -q "^- $plugin (enabled" || fail "agy has no enabled $plugin"
      for skill in "$room/.gemini/config/plugins/$plugin"/skills/*/; do
        agy_hides "$room" "$(basename "$skill")" ||
          fail "agy's skills.json does not hide the file copy of $plugin skill $(basename "$skill")"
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
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" ||
    fail "pinned marketplace re-add exited with an error"

  grep -Fq "claude plugin marketplace remove $MARKETPLACE_NAME" "$trace" ||
    fail "the refused add did not remove the pinned marketplace"
  jq -e --arg name "$MARKETPLACE_NAME" --arg repo "$MARKETPLACE_SOURCE" --arg ref "$MARKETPLACE_REF" \
    '.extraKnownMarketplaces[$name].source == {source: "github", repo: $repo, ref: $ref}' \
    "$mock_home/.claude/settings.json" >/dev/null ||
    fail "settings do not pin $MARKETPLACE_NAME at $MARKETPLACE_REF after the re-add"

  grep -Fq "claude plugin marketplace update $MARKETPLACE_NAME" "$trace" ||
    fail "re-add did not run marketplace update"
  for plugin in $PLUGINS; do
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
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" ||
    fail "Codex marketplace re-add exited with an error"

  grep -Fq "codex plugin marketplace remove $CODEX_MARKETPLACE_NAME" "$trace" ||
    fail "the refused Codex add did not remove the marketplace"
  [ "$(grep -Fc "codex plugin marketplace add $MARKETPLACE_SOURCE --ref $MARKETPLACE_REF" "$trace")" -eq 2 ] ||
    fail "Codex marketplace was not added again at $MARKETPLACE_REF after the remove"
  for plugin in $PLUGINS; do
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
exit 0
EOF
  trace_stub "$mock_bin" "$trace" npx
  chmod +x "$mock_bin/claude" "$mock_bin/agy"

  printf 'install check, non-blocking Claude marketplace failure\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" >"$out" 2>&1 || rc=$?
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
  for plugin in $PLUGINS; do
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
  set -- $(pins | head -n 1)
  printf 'x' >>"$tampered/$1@$2/$1-$2.tar"
  trace_stub "$mock_bin" "$trace" agy
  trace_stub "$mock_bin" "$trace" npx

  printf 'install check, tampered release archive\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" MOO_RELEASE_URL="file://$tampered" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when an archive does not match its pin"
  grep -Fq "$1 $2 release archive does not match its pinned sha256" "$out" ||
    fail "the mismatch for $1 was not reported"
  if grep -Eq "^(agy plugin install|npx .* add) .*/$1( |$)" "$trace"; then
    fail "$1 was installed from an archive that does not match its pin"
  fi
  grep -Eq "^agy plugin install .*/$(pins | sed -n 2p | cut -d' ' -f1)$" "$trace" ||
    fail "the other plugins were not installed after $1 failed its pin"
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
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" MOO_RELEASE_URL="file://$STAGED" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when hope install fails"

  if grep -Fq "claude plugin update hope@$MARKETPLACE_NAME" "$trace"; then
    fail "dependent hope update ran after hope install failed"
  fi
  for plugin in ${PLUGINS#hope }; do
    grep -Fq "claude plugin install $plugin@$MARKETPLACE_NAME --scope user" "$trace" ||
      fail "independent plugin $plugin was not installed after hope failed"
    grep -Fq "claude plugin update $plugin@$MARKETPLACE_NAME" "$trace" ||
      fail "independent plugin $plugin was not updated after hope failed"
  done
  settings_written "$mock_home" || fail "settings outputStyle or pinned ref was not written after single-plugin failure"
  summary_has_sections "$out"
}

line=$(page_line)
[ "$(printf '%s\n' "$line" | grep -c .)" -eq 1 ] || fail "expected one install line in $SOURCE, found: $line"
if [ $# -gt 0 ]; then
  line=$(printf '%s\n' "$line" | sed "s|https://[^ ]*|$1|")
fi

url=$(script_url "$line")
[ -n "$url" ] || fail "no script url in the install line: $line"
wait_until "$url to serve this commit's $CHECKOUT_SCRIPT" origin_serves_checkout_script "$url"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
wait_for_releases
verify_releases
STAGED="$work/releases"
stage_releases "$STAGED"
room="$work/room"
fetched_script="$work/install.sh"
curl -fsSL "$url" >"$fetched_script"
mkdir -p "$room/$OTHER_AGENT_HOME"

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

check_pinned_marketplace_readded "$work/sim-readd" "$fetched_script"
check_codex_marketplace_readded "$work/sim-codex-readd" "$fetched_script"
check_nonblocking_claude_marketplace_failure "$work/sim-claude-fail" "$fetched_script"
check_tampered_release_installs_nothing "$work/sim-tampered" "$fetched_script"
check_nonblocking_single_plugin_failure "$work/sim-plugin-fail" "$fetched_script"

printf 'install check passed: %s enabled, marketplace pinned, style %s, skill files in .agents only, older-ref re-run, release archives pinned and attested, and failure isolation verified\n' "$PLUGINS" "$OUTPUT_STYLE"
