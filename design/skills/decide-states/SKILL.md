---
name: decide-states
description: Decide every state a screen can be in before styling it, and see each one with worst-case data. Use when starting or reviewing a screen, form, list or data view.
---

1. List the states beyond the one on the mock: waiting, empty, failed, partial, one item, many items, long or odd values, and for each control hover, focus, pressed, disabled.
2. Give each state a verdict in words: applies (what it shows), does not apply (why), or open. Settle the open ones with the person who owns the product before drawing.
3. Build one worst-case dataset from what the data source really allows: the longest accepted value, the most items, the fewest, a missing field, text in other scripts. Every value must be one a real user could produce.
4. Feed it through the loader, API layer or props path that feeds the normal data. Edit no markup or style by hand to fake it.
5. Render every state with it. For each field that meets a fixed space, choose truncate, wrap or clamp, and a way to reach the full value.
6. Word each failure as a failure: what failed, what the person can do, who acts next.

Worst-case data over tidy sample data: short names hide truncation, overflow and wrapping faults until a real user hits them.

## Check

Every state on the list has a verdict and, if it applies, a render. The worst-case and normal renders come from one component and one data path, so only the data differs. No render clips, overlaps or shifts the layout.
