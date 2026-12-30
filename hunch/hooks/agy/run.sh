#!/bin/sh
# POSIX-only hook wrapper (on Windows, run under WSL2).
if command -v node >/dev/null 2>&1; then
  found=$(node -p 'const [a, b] = process.versions.node.split(".").map(Number); `${process.versions.node} ${a > 23 || (a === 23 && b >= 6) || (a === 22 && b >= 18)}`' </dev/null 2>/dev/null)
  case $found in
    (*" true")
      exec node "$(dirname "$0")/run.ts"
      ;;
    (*) off="hunch hooks are off: node ${found%% *} cannot run TypeScript; hunch needs node 22.18 or 23.6 or newer" ;;
  esac
else
  off="hunch hooks are off: node is not on PATH"
fi
input=$(cat)
transcript=$(printf '%s' "$input" | sed -n 's/.*"transcriptPath": *"\([^"]*\)".*/\1/p')
if grep -qsF "$off" "$transcript"; then
  printf '{}'
else
  printf '{"injectSteps":[{"systemMessage":{"systemMessage":"%s"}}]}' "$off"
fi
