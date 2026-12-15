#!/bin/sh
# Writes a plugin's folder at a commit to stdout as a tar. git archive stamps
# every entry with the commit's time, so one commit always gives the same
# bytes, and the pinned sha256 can be rebuilt by anyone.
#
# Usage: plugin-archive.sh <plugin> <commit>
set -eu

git archive --format=tar "$2" "$1"
