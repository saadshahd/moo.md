#!/usr/bin/env bash
# Sourced by the gate tests: throwaway repos and one expectation per behaviour.
# Set `gate` to the gate under test before calling expect.
fails=0
err=$(mktemp "${TMPDIR:-/tmp}/gate-err.XXXXXX")

repo() {
  cd "$(mktemp -d "${TMPDIR:-/tmp}/gate-repo.XXXXXX")"
  git init -q && git config user.email t@t && git config user.name t
  git commit -q --allow-empty -m root
}

expect() { # expect <block|pass|crash> <name>; a crash must block the commit
  local code=0 got
  /bin/bash "$gate" 2>"$err" || code=$?
  if grep -q 'crashed at line' "$err"; then
    got=crash; [ "$code" -eq 1 ] || got="crash that exited $code"
  elif [ "$code" -eq 0 ]; then got=pass
  else got=block; fi
  if [ "$got" = "$1" ]; then echo "ok   $2"; else echo "FAIL $2 (got $got)"; cat "$err"; fails=$((fails + 1)); fi
}

finish() {
  [ "$fails" -eq 0 ] && echo 'all passed' || { echo "$fails failed"; exit 1; }
}
