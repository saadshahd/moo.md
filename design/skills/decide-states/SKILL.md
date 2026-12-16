---
name: decide-states
description: Decide every state a screen can be in before styling it, and see each one with worst-case data. Use when starting or reviewing a screen, form, list or data view.
---

1. List the states beyond the one on the mock: waiting, empty, failed, partial, one item, many items, long or odd values, and for each control hover, focus, pressed, disabled.
2. Give each state a verdict in words: applies (what it shows), does not apply (why), or open. Settle the open ones with the person who owns the product before drawing.
3. Build one worst-case dataset from what the data source really allows: the longest accepted value, the most items, the fewest, a missing field, text in other scripts. Every value must be one a real user could produce.
4. Feed it through the loader, API layer or props path that feeds the normal data. Edit no markup or style by hand to fake it.
5. Render every state with it. For each field that meets a fixed space, choose truncate, wrap or clamp, and a way to reach the full value.
6. Measure each region's loaded render with real data, and size its waiting state (skeleton, placeholder) to those measures, never to a guess.
7. Load every state change on the slowest network the product serves, cache off, at the narrowest and widest width. Record each box that moves after first paint: a font swapping, an image or data arriving, a number changing width. Fix each by reserving its space.
8. Word each failure as a failure: what failed, what the person can do, who acts next.

## Check

Every state on the list has a verdict and, if it applies, a render. The worst-case and normal renders come from one component and one data path, so only the data differs. No render clips, overlaps or shifts the layout. Each waiting state matches its loaded measures, and step 7's record lists no box that moves.
