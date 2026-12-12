#!/bin/sh
# Clean-room check of the install page's one line.
#
# Reads the line from src/install.ts, where every page that shows it takes it
# from, waits until its URL serves this checkout's public/install.sh, so a
# push is checked after roundup.sh picks it up from main, runs the line in an empty home that
# holds Claude Code and one other agent, and passes only when:
# - First run + re-run (after dropping the marketplace's settings entry) +
#   pinned-ref re-run (when moo.md is already registered at an older pinned SHA)
#   all exit 0 with plugins enabled, auto-update on, output style set, every
#   plugin skill copied to .agents only, and (when agy is installed) agy
#   plugins enabled and file copies hidden in skills.json.
# - An already-added marketplace whose `marketplace add` fails (e.g. older
#   Claude CLI rejecting a pinned ref) still updates and installs plugins cleanly.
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
DEPLOY_POLL_SECONDS=15
DEPLOY_TIMEOUT_SECONDS=900
MARKETPLACE_NAME="moo.md"
PLUGINS="hope hold hunch craft structure design sound"
OUTPUT_STYLE="hold:Plain"
OTHER_AGENT_HOME=".codex"
PINNED_REF="57a9814c1b07c2248c2a30967e3cfef8b5c9a70e"

fail() {
  printf 'install check failed: %s\n' "$*" >&2
  exit 1
}

page_line() {
  sed -n 's/.*"\(curl [^"]* | sh\)".*/\1/p' "$SOURCE"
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
}

check_existing_pinned_marketplace_fallback() {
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
      "repo": "saadshahd/moo.md",
      "ref": "$PINNED_REF"
    }
  }
}
EOF
  printf '{}\n' >"$mock_home/.claude/settings.json"

  cat >"$mock_bin/claude" <<EOF
#!/bin/sh
printf 'claude %s\n' "\$*" >>"$trace"
case "\$*" in
  *"--marketplace"*)
    printf 'unexpected --marketplace flag: %s\n' "\$*" >&2
    exit 99
    ;;
  "plugin marketplace add "*)
    printf '✘ Failed to add marketplace: Marketplace "%s" is already added from a different source (github:saadshahd/moo.md@%s).\n' "$MARKETPLACE_NAME" "$PINNED_REF" >&2
    exit 1
    ;;
  "plugin marketplace list --json")
    printf '[{"name":"%s","source":"github","repo":"saadshahd/moo.md","ref":"%s"}]\n' "$MARKETPLACE_NAME" "$PINNED_REF"
    exit 0
    ;;
  "plugin marketplace update $MARKETPLACE_NAME"|"plugin install "*| "plugin update "*)
    exit 0
    ;;
esac
exit 1
EOF
  cat >"$mock_bin/agy" <<EOF
#!/bin/sh
printf 'agy %s\n' "\$*" >>"$trace"
exit 0
EOF
  cat >"$mock_bin/npx" <<EOF
#!/bin/sh
printf 'npx %s\n' "\$*" >>"$trace"
exit 0
EOF
  chmod +x "$mock_bin/claude" "$mock_bin/agy" "$mock_bin/npx"

  printf 'install check, existing pinned-marketplace fallback\n'
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" sh "$script_file" ||
    fail "existing pinned-marketplace fallback exited with an error"

  grep -Fq "claude plugin marketplace update $MARKETPLACE_NAME" "$trace" ||
    fail "fallback did not run marketplace update"
  for plugin in $PLUGINS; do
    grep -Fq "claude plugin install $plugin@$MARKETPLACE_NAME --scope user" "$trace" ||
      fail "fallback did not install $plugin@$MARKETPLACE_NAME"
    grep -Fq "claude plugin update $plugin@$MARKETPLACE_NAME" "$trace" ||
      fail "fallback did not update $plugin@$MARKETPLACE_NAME"
  done
  jq -e --arg style "$OUTPUT_STYLE" '.outputStyle == $style' "$mock_home/.claude/settings.json" >/dev/null ||
    fail "fallback did not set outputStyle"
  jq -e --arg name "$MARKETPLACE_NAME" '.extraKnownMarketplaces[$name] | .autoUpdate == true and .source != null' "$mock_home/.claude/settings.json" >/dev/null ||
    fail "fallback did not set autoUpdate"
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
  cat >"$mock_bin/npx" <<EOF
#!/bin/sh
printf 'npx %s\n' "\$*" >>"$trace"
exit 0
EOF
  chmod +x "$mock_bin/claude" "$mock_bin/agy" "$mock_bin/npx"

  printf 'install check, non-blocking Claude marketplace failure\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when Claude marketplace add fails"

  if grep -Fq "claude plugin install" "$trace"; then
    fail "dependent Claude plugin installs ran after marketplace failure"
  fi
  if grep -Fq "claude plugin marketplace update" "$trace"; then
    fail "dependent Claude marketplace update ran after marketplace failure"
  fi
  for plugin in $PLUGINS; do
    grep -Fq "agy plugin install https://github.com/saadshahd/moo.md/tree/main/$plugin" "$trace" ||
      fail "agy install did not continue for $plugin after Claude failure"
    grep -Fq "npx --yes skills@latest add saadshahd/moo.md/$plugin" "$trace" ||
      fail "other-agent skill copy did not continue for $plugin after Claude failure"
    jq -e --arg name "sample-$plugin" '.exclude | index($name) != null' "$mock_home/.gemini/config/skills.json" >/dev/null ||
      fail "agy skills.json did not exclude sample-$plugin after Claude failure"
  done
  grep -Fq "Succeeded:" "$out" || fail "summary missing Succeeded section"
  grep -Fq "Skipped:" "$out" || fail "summary missing Skipped section"
  grep -Fq "Failed:" "$out" || fail "summary missing Failed section"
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
      "repo": "saadshahd/moo.md"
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
  cat >"$mock_bin/agy" <<EOF
#!/bin/sh
printf 'agy %s\n' "\$*" >>"$trace"
exit 0
EOF
  cat >"$mock_bin/npx" <<EOF
#!/bin/sh
printf 'npx %s\n' "\$*" >>"$trace"
exit 0
EOF
  chmod +x "$mock_bin/claude" "$mock_bin/agy" "$mock_bin/npx"

  printf 'install check, non-blocking single-plugin failure\n'
  rc=0
  env -i HOME="$mock_home" PATH="$mock_bin:$PATH" sh "$script_file" >"$out" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "expected non-zero exit when hope install fails"

  if grep -Fq "claude plugin update hope@$MARKETPLACE_NAME" "$trace"; then
    fail "dependent hope update ran after hope install failed"
  fi
  for plugin in hold hunch craft structure design sound; do
    grep -Fq "claude plugin install $plugin@$MARKETPLACE_NAME --scope user" "$trace" ||
      fail "independent plugin $plugin was not installed after hope failed"
    grep -Fq "claude plugin update $plugin@$MARKETPLACE_NAME" "$trace" ||
      fail "independent plugin $plugin was not updated after hope failed"
  done
  jq -e --arg style "$OUTPUT_STYLE" '.outputStyle == $style' "$mock_home/.claude/settings.json" >/dev/null ||
    fail "settings outputStyle was not written after single-plugin failure"
  jq -e --arg name "$MARKETPLACE_NAME" '.extraKnownMarketplaces[$name] | .autoUpdate == true and .source != null' "$mock_home/.claude/settings.json" >/dev/null ||
    fail "settings autoUpdate was not written after single-plugin failure"
  grep -Fq "Succeeded:" "$out" || fail "partial failure summary missing Succeeded section"
  grep -Fq "Skipped:" "$out" || fail "partial failure summary missing Skipped section"
  grep -Fq "Failed:" "$out" || fail "partial failure summary missing Failed section"
}

line=$(page_line)
[ "$(printf '%s\n' "$line" | grep -c .)" -eq 1 ] || fail "expected one install line in $SOURCE, found: $line"
if [ $# -gt 0 ]; then
  line=$(printf '%s\n' "$line" | sed "s|https://[^ ]*|$1|")
fi

url=$(script_url "$line")
[ -n "$url" ] || fail "no script url in the install line: $line"
wait_for_deploy "$url"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
room="$work/room"
fetched_script="$work/install.sh"
curl -fsSL "$url" >"$fetched_script"
mkdir -p "$room/$OTHER_AGENT_HOME"

printf 'install check, first run: %s\n' "$line"
in_room sh -c "$line" || fail "the first run exited with an error"
drop_marketplace_entry

printf 'install check, again run: %s\n' "$line"
in_room sh -c "$line" || fail "the again run exited with an error"
verify_clean_room_state

pin_marketplace_ref
printf 'install check, pinned-ref re-run: %s\n' "$line"
in_room sh -c "$line" || fail "the pinned-ref re-run exited with an error"
verify_clean_room_state
jq -e --arg name "$MARKETPLACE_NAME" '.[$name].source.ref == null and .[$name].source.sha == null' \
  "$room/.claude/plugins/known_marketplaces.json" >/dev/null ||
  fail "pinned-ref re-run left $MARKETPLACE_NAME pinned in known_marketplaces.json"
jq -e --arg name "$MARKETPLACE_NAME" '.extraKnownMarketplaces[$name].source.ref == null and .extraKnownMarketplaces[$name].source.sha == null' \
  "$room/.claude/settings.json" >/dev/null ||
  fail "pinned-ref re-run left $MARKETPLACE_NAME pinned in settings.json"

check_existing_pinned_marketplace_fallback "$work/sim-fallback" "$fetched_script"
check_nonblocking_claude_marketplace_failure "$work/sim-claude-fail" "$fetched_script"
check_nonblocking_single_plugin_failure "$work/sim-plugin-fail" "$fetched_script"

printf 'install check passed: %s enabled, auto-update on, style %s, skill files in .agents only, pinned-ref re-run and failure isolation verified\n' "$PLUGINS" "$OUTPUT_STYLE"
