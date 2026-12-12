---
name: smooth
description: Count what slowed the agents down in this project, from their transcripts, the commits the person reverted and their review comments, over the last day, week or month (default day), and leave one fix for the friction that recurred most, on a smooth/YYYY-MM-DD branch you keep or drop. Run it nightly from a scheduled task. Costs one Sonnet call on a day with a fix, none otherwise. Use when asked to find what keeps slowing agents down, or from a scheduled run.
---

Reads Claude Code's transcripts only; where it finds none, stop and report that.

Run `${CLAUDE_SKILL_DIR}/scripts/smooth.sh <window>` from the project root, where `<window>` is `day`, `week` or `month`, read from the ask (none named → `day`). Run it in the foreground: a scheduled run may end before a background job does. It fails → show its error and stop.

When it ends, show its output as it printed it.
