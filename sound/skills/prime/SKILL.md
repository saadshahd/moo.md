---
name: prime
description: Load the repo's .claude/sound/ taste rules before coding.
---

If the repo has no `.claude/sound/` directory, do nothing.

Otherwise: the project's taste rules live under `.claude/sound/`, grouped into topic folders (`<topic>/<rule-name>.md`). Before you write, browse the tree to see which topics bear on the surfaces you'll touch. Read a rule's file when its situation comes up, and make sure your code meets every rule that governs a surface you change. If the work reaches a surface you had not planned to touch, browse the tree again for that surface before writing it.

When two rules pull opposite ways on one surface, check each rule's Not-when and Cross-ref first. Where none applies, the rule protecting correctness or debuggability outranks the one protecting style.
