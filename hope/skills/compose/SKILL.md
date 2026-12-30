---
name: compose
description: Plan and chain skills when an ask has several parts or names several.
---

## Plan

Use a subagent for exploratory reading of the local workspace, keeping the main thread's context for the composition itself.

Choose the skills that matter to the ask, scaled to it — one skill per outcome. Split mixed asks into invariant (provable/mechanical), empirical (falsifiable rate), and value (human choice) parts — invariants first, value definitions before empirical targets. When how to act isn't obvious (recipe vs analysis vs probe vs stabilize), make **regime** skill stage 1 before picking planning or probing stages. Define the stages the ask needs, within this session or across sessions; a single skill can fire more than once, at different stages. For each chosen skill, conclude its useful-when: the condition in this conversation that will call for it.

Before stage 1, write a compact stage plan: `stage -> skill -> input artifact -> output artifact -> wrong-if`.

## Invoke

Work the ask, invoking one skill per step as the conversation reaches its condition, in dependency order. Pass an explicit handoff artifact from each stage to the next. When a subagent runs a stage, have it write its artifact to a file and return the path, and give the next stage that path, never a retelling. Never merge two skills into a single unseparated pass:

1. Invoke the stage's skill. As its body loads, conclude its wrong-if — the conditions under which it refuses.
2. Before answering, check the wrong-if against what came out; if it trips, correct the output in the same turn. When a skill's check fails, fix the work, never the check — unless the check tests the wrong layer or cannot fail on a planted break; fix the check first.

When iterating a draft against a rubric, write the draft at full effort before scoring it, and stop at a hard round cap.

When the user adds to the ask, changes it or makes it more exact, plan again over the whole ask as it now stands, and keep the finished work that still fits it.

A wrong-if trip, or a turn where no chosen skill's condition fits, amends the one held belief that failed — re-derive the chosen set only if needed. A check that fails late sends the work back to the stage that made the fault. The loop ends when the ask is met and each check holds on the final work, or the user stops the composing.

## Result

Present the worked ask in the user's terms without narrating internal skill names or routing steps. Where the user stopped the composing, name the work still undone, in the ask's terms.

The ask's words admit two readings that would build different things → use **clarify** skill, then compose over what the pick settles.
