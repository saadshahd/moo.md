---
name: ratchet-count
description: Count one kind of fault, freeze the count as a baseline, and fail any change that raises it. Use when a design system is being adopted or migrated, or a fault such as a hard-coded value or a lint or type suppression is too widespread to fix at once.
---

1. Name the one fault to count, such as a raw value where a token exists or an `eslint-disable`, and the way to detect it in code.
2. Count it per area, where an area is a directory or module that one owner changes. Check the detector on a small sample by hand and state how many of its hits are wrong; a wrong hit that would fail a change is a detector defect, so fix the detector or exempt that line with a reason.
3. Write the counts to a committed baseline file before changing any code.
4. Add a check that runs with the project's own tests or lint, or as a new script when it has none, and fails when an area's count is above its baseline (a new fault) or below it (a stale baseline).
5. After each fix, lower that area's baseline to the new count in the same change. A baseline at zero stays at zero.
6. Raise a baseline only with a written reason on the change that raises it.

The detector needs a rule for what counts as a fault and none is written → use **read-host-system** skill (reads the project's existing design system and token files).

## Check

The baseline file exists and holds a count per area. A change that adds one new fault makes the check fail; a change that removes one fails until it lowers the baseline. The detector's stated wrong-hit count is on record.
