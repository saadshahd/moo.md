#!/bin/bash
# project.sh — sourced: where a project's sessions and notes live.

# The git root of $1, default the current folder. Fails when $1 is not in a repo.
project_root() {
  git -C "${1:-.}" rev-parse --show-toplevel 2>/dev/null || { echo "smooth: ${1:-.} is not in a git repo" >&2; return 2; }
}

claude_config() { printf %s "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"; }

# The name Claude Code gives the transcript folder of the project at $1.
transcript_key() { printf %s "$1" | sed 's/[^A-Za-z0-9]/-/g'; }

# The auto-memory folder of the project at $1.
memory_folder() { printf %s "$(claude_config)/projects/$(transcript_key "$1")/memory"; }
