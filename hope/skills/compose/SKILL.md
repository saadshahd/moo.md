---
name: compose
description: Plan the skills an ask needs, invoke each as its condition arrives. Use when the ask has multiple aspects that different skills carry, or the user named multiple skills.
---

## Plan

Use a subagent for exploratory reading, keeping the main thread's context for the composition itself.

Choose the skills that matter to the ask, scaled to it — one skill per outcome. Split mixed asks into invariant (provable/mechanical), empirical (falsifiable rate), and value (human choice) parts — invariants first, value definitions before empirical targets. When how to act isn't obvious (recipe vs analysis vs probe vs stabilize), make **regime** skill stage 1 before picking planning or probing stages. Define the stages the ask needs, within this session or across sessions; a single skill can fire more than once, at different stages. For each chosen skill, conclude its useful-when: the condition in this conversation that will call for it.

## Invoke

Work the ask, invoking each skill as the conversation reaches its condition, in dependency order:

1. Invoke it. As its body loads, conclude its wrong-if — the conditions under which it refuses.
2. After the output, silently check the wrong-if against what came out; if it trips, correct the output in the same turn. When a skill's check fails, fix the work, never the check — unless the check tests the wrong layer or cannot fail on a planted break; fix the check first.

When the user adds to the ask, changes it or makes it more exact, plan again over the whole ask as it now stands, and keep the finished work that still fits it.

A wrong-if trip, or a turn where no chosen skill's condition fits, amends the one held belief that failed — re-derive the chosen set only if needed. A check that fails late sends the work back to the stage that made the fault. The loop ends when the ask is met and each check holds on the final work, or the user stops the composing.

## Result

The worked ask is the result, and nothing about the skills that built it. Where the user stopped the composing, name the work still undone, in the ask's terms.

The ask's words admit two readings that would build different things → use **clarify** skill, then compose over what the pick settles.
