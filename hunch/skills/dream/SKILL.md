---
name: dream
description: Check this project's memory notes against the repo, fix the ones that went false, and tidy the index, as one git commit you can revert. Checks only notes that are new or name a changed file; pass `all` to check every note. Costs one Sonnet call per 15 notes, plus one.
disable-model-invocation: true
---

Reads Claude Code's auto-memory and transcripts only; on agy, stop and report that.

Run `<skill-dir>/scripts/dream.sh <memory-dir> [all]` from the project root, in the background: it takes minutes. `<skill-dir>` is the directory containing this `SKILL.md`, `<memory-dir>` is the auto-memory directory your system prompt names, and `[all]` is `all` if the ask passed it. It fails → show its error and stop.

When it ends, show its output as it printed it.
