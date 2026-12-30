---
name: smooth
description: Find what keeps slowing agents down here and fix the top one.
---

Reads Claude Code's transcripts only; where it finds none, stop and report that.

(`${CLAUDE_SKILL_DIR}` is the folder holding this `SKILL.md`.)

Run `${CLAUDE_SKILL_DIR}/scripts/smooth.sh <window>` from the project root, where `<window>` is `day`, `week` or `month`, read from the ask (none named → `day`). Run it in the foreground: a scheduled run may end before a background job does. It fails → show its error and stop.

When it ends, show its output as it printed it.
