---
name: show-hidden-state
description: Show what the thing hides at every step, movable forward and back, each effect beside its cause. Use when the reader cannot follow the thing because its working state, such as a stack, a queue, a cursor or an intermediate value, is not visible.
---

1. List the values the thing holds between steps and its output never shows. Keep only those the behavior turns on.
2. Split the run into steps of one effect each. Drop a step that changes no kept value.
3. At every step show every kept value, with the change beside the line that caused it.
4. Let the reader move to any step, forward and back; a step looks the same each time. In chat, the reader names the step and the reply shows it.
5. Read the values from a real run where one is cheap. Label any other value approximate at its step, and end by saying what stays approximate.

Every value at every step over a summary at the end: the reader learns the state from how it changes.

## Check

Run the real thing on the same input. Wherever that run can be read, every value not labeled approximate matches it.
