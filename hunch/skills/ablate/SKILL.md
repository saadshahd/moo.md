---
name: ablate
description: Keep a rule only if taking it out makes agents' work worse on real tasks, measured over repeated runs. Use when a rule, skill line or prompt section costs attention or tokens and nothing shows it earns its place.
---

1. Name one to three rules to test, each by file and line, and the mistake each one prevents.
2. Build the task set from the project's own history — transcripts, reverted commits, review comments: tasks where that mistake can happen, and tasks where the rule must change nothing. Give each task a pass condition that reads the same way every time, and before any run show it failing an output that makes the mistake; one that takes judgment → use **anchor** skill.
3. Run every task in two arms: the files as they are, and the files with one rule removed and nothing else changed. Use a fresh session per run and at least five runs per arm. An agent's output has a pass rate; one run shows nothing.
4. Score each run by its pass condition. Where a model judges, run the judge twice with the two outputs swapped; a verdict that flips counts as a tie.
5. Put the rule back before testing the next one, so each result stands alone.
6. Decide per rule, from the two pass rates:
   - Without the rule, no worse, or the gap sits inside the spread between runs of one arm → delete the rule.
   - Without it, worse, and code, a type, a lint or a test could stop the mistake → use **raise** skill.
   - Without it, worse, and only judgment stops the mistake → keep it, with the rates on record beside it.

The whole thing is in doubt, not one rule of it → use **rival** skill.

## Check

Each rule has a verdict, with both arms' pass rates and run counts. The task set holds tasks where the rule must change nothing.
