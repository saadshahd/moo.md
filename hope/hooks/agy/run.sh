#!/bin/sh
input=$(cat)
if command -v node >/dev/null 2>&1; then
  printf '%s' "$input" | node "$(dirname "$0")/run.ts"
  exit
fi
off="hope hooks are off: node is not on PATH"
transcript=$(printf '%s' "$input" | sed -n 's/.*"transcriptPath": *"\([^"]*\)".*/\1/p')
if grep -qsF "$off" "$transcript"; then
  printf '{}'
else
  printf '{"injectSteps":[{"systemMessage":{"systemMessage":"%s"}}]}' "$off"
fi
