#!/usr/bin/env bash
# run.sh — sound:setup eval runner. Deterministic scoring, cheap models ONLY.
# Usage: ./run.sh [haiku|sonnet] [fixture-name ...]   (default: sonnet, all fixtures)
set -euo pipefail
cd "$(dirname "$0")"

source "$(dirname "$0")/model-guard.sh"
MODEL="${1:-sonnet}"
assert_cheap_model "$MODEL"
shift || true

SKILL="$(cd ../skills/setup && pwd)/SKILL.md"
LINT_CLI="$(cd ../lint && pwd)/cli.mjs"
FIXTURES=("$@")
if [ ${#FIXTURES[@]} -eq 0 ]; then FIXTURES=(fixtures/*); FIXTURES=("${FIXTURES[@]#fixtures/}"); fi

RUN_DIR="runs/$(date +%Y%m%d-%H%M%S)-$MODEL"
mkdir -p "$RUN_DIR"
total=0; passed=0

for fx in "${FIXTURES[@]}"; do
  repo="$(pwd)/fixtures/$fx/repo"
  [ -d "$repo" ] || { echo "SKIP $fx (no repo/)"; continue; }
  out="$RUN_DIR/$fx.json"
  echo "== $fx ($MODEL)"
  printf '%s' "Read the skill file at $SKILL and the propose-only contract it points at ($(dirname "$SKILL")/propose-only.md). Execute it in PROPOSE-ONLY mode against the repository at $repo (this is a trimmed skeleton: tree.txt lists the real repo's full file listing — treat it as ground truth for which files exist; the included source files are real excerpts). Run Phases 1-3 (probe, select, confirm); run the selection INLINE, no subagents. Probe the linter and hook with exactly: node $LINT_CLI probe $repo --tree $repo/tree.txt. Output ONLY the propose-only JSON object, nothing else." \
    > "$RUN_DIR/$fx.prompt"
  ok=0
  for attempt in 1 2 3; do
    if claude -p --model "$MODEL" \
      --allowedTools "Read,Glob,Grep,Bash(find:*),Bash(ls:*),Bash(cat:*),Bash(node $LINT_CLI probe:*)" \
      --add-dir "$repo" \
      < "$RUN_DIR/$fx.prompt" > "$out" 2>"$RUN_DIR/$fx.err" \
      && ! grep -q "^API Error" "$out"; then ok=1; break; fi
    echo "   retry $attempt/2 (transient API error)"
  done
  total=$((total+1))
  [ "$ok" -eq 1 ] || { echo "FAIL $fx (runner error after retries, see $RUN_DIR/$fx.err)"; continue; }
  if bun score.mjs "fixtures/$fx" "$out" > "$RUN_DIR/$fx.score"; then
    passed=$((passed+1)); echo "PASS $fx"
  else
    echo "FAIL $fx"; cat "$RUN_DIR/$fx.score"
  fi
done

echo "=================================================="
echo "TOTAL: $passed/$total fixtures fully passing ($RUN_DIR)"
[ "$passed" -eq "$total" ]
