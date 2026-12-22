---
name: raise
description: Put a correction that keeps coming back at the strongest level that enforces it — code, then a check, then a skill, then CLAUDE.md. Use when about to add a rule to CLAUDE.md, AGENTS.md or a skill, to give an agent the same correction a second time, or to fix a bug of a kind fixed before.
---

Find the cause first: the fact, step or command the agent lacked, or the mistake it repeats. A repeated mistake often copies an example in the code; that example is the cause. A bug of a kind fixed before → read the recent fix commits of that kind: the cause is the design that lets the kind happen.

Fix it at the highest level that works:

1. The project's code or layout: one supported way, with the wrong way gone. A command keeps failing → a script in the repo, named in `CLAUDE.md`.
2. A type, lint or test whose failure names the fix, in the shape of a check the project already has. A new check clears every existing violation in the same change and adds no suppression; too many to clear at once → use **ratchet-count** skill.
3. A step sequence repeats → a project skill, `.claude/skills/<name>/SKILL.md`. A skill for it exists → change that skill. A skill ran and the agent then failed → that skill.
4. Every session needs a fact → the project's `CLAUDE.md`. Some sessions need it → a memory note, where the project keeps them.

The project already states the fact or rule and agents still miss it → rewording it is no fix: enforce it a level above where it is written. A review comment is no level: a correction given twice goes up this list.

Make the smallest change that removes the cause. Match the file's own style.

The cause sits outside this project (a plugin, a tool, the machine) → change nothing, and name where it sits.

## Check

The change sits at one level, and the reply says why each level above it would not work.
