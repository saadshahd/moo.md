#!/bin/sh
# POSIX sh; on Windows, run it under WSL2.
if [ "${MOO_HOOKS_IN_SDK:-}" != "1" ]; then
  case "${CLAUDE_CODE_ENTRYPOINT:-}" in
    (sdk-*) printf '{}'; exit 0 ;;
  esac
fi
if command -v node >/dev/null 2>&1; then
  exec node "$(dirname "$0")/plain.mjs"
fi
if [ "${HOLD_PLAIN:-}" = "0" ] || [ "${MOO_PLAIN:-}" = "0" ]; then
  printf '{}'
  exit 0
fi
case "$(cat)" in
  (*'"source":"resume"'*|*'"source":"fork"'*) printf '{}'; exit 0 ;;
esac
style="$(dirname "$0")/../../output-styles/plain.md"
if [ -r "$style" ]; then
  printf 'Answer in the hold:Plain style for this whole session:\n\n'
  awk 'seen >= 2 { print } /^---$/ { seen++ }' "$style"
else
  printf '{"systemMessage":"hold Plain style is off: %s is missing"}' "$style"
fi
