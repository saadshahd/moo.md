---
name: fix-in-order
description: Repair a screen in passes, ordered so that each pass does not undo the next, and finish a pass across the whole screen before starting another. Use when repairing several kinds of fault on one screen, palette or layout.
---

1. List the fault kinds present, such as spacing, contrast or alignment, one line each.
2. Order the kinds. Put first the kind whose repair changes how the others read, because a later kind judged first would be fixed twice. Write the reason beside each position.
3. Take the first kind. Fix it everywhere on the screen, not on one region.
4. Re-measure that kind on the render against the bar the work sets for it. Start the next only when it meets that bar.
5. After each pass, check that no earlier kind regressed.
6. Fix one aspect per change: a color fault changes one channel, a spacing fault one gap.

Whole-screen passes over region-by-region polish: finishing one region first sets values the others then have to match.

The order of passes is the work's to name; skip any fixed list of kinds.

Findings still to be written → use **cite-evidence** skill.

## Check

The record lists the kinds in order with a reason for each position. Each pass shows its before and after measure, and no later pass changed a kind already closed.
