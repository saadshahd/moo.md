#!/bin/sh
case "$(cat)" in
(*'"source":"resume"'*) exit 0 ;;
esac
style="$(dirname "$0")/../../output-styles/plain.md"
if [ -r "$style" ]; then
  printf 'Answer in the hold:Plain style for this whole session:\n\n'
  awk 'seen >= 2 { print } /^---$/ { seen++ }' "$style"
else
  printf '{"systemMessage":"hold Plain style is off: %s is missing"}' "$style"
fi
