---
name: smooth
description: Count what slowed the agents down in this project, from their transcripts, the commits the person reverted and their review comments, over the last day, week or month (default day), and leave one fix for the friction that recurred most, on a smooth/<date> branch you keep or drop. Run it nightly from a scheduled task. Costs one Sonnet call on a day with a fix, none otherwise.
disable-model-invocation: true
---

Reads Claude Code's transcripts only; on agy, stop and report that.

Run `<skill-dir>/scripts/smooth.sh <window>` from the project root, where `<skill-dir>` is the directory containing this `SKILL.md` and `<window>` is `day`, `week` or `month`, read from the ask (none named → `day`). Run it in the foreground: a scheduled run may end before a background job does. It fails → show its error and stop.

When it ends, show its output as it printed it.
