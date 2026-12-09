---
name: brief
description: Brief finished work so whoever decides on it knows in ten seconds what it does, how big it is and where it lands. Use when someone must decide on work they did not watch being made.
---

Read the work itself, never a report about it: an agent's summary or a suggested rerun proves nothing. For code, that is the commits since the merge base and the lines changed per file.

A part that is not this work's blocks the brief: a stray commit, an unasked change riding along, a result from an old run. Name it on the first line and stop.

Otherwise give these parts in order, each cut to what helps the reader decide:

| Part         | Holds                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What changes | One sentence on what changes for the people it reaches                                                                                                                                                |
| Size         | How much there is, split into the part that does the job and the part that supports it, such as app code against tests and docs; the first is the figure to read                                      |
| Areas        | A table of area, items, size and what changed, one row per area the work touches                                                                                                                      |
| Map          | Only where Mermaid renders, such as a Pad or a PR body: a left-to-right flowchart, areas as subgraphs, changed items as nodes, arrows for the path the work adds or fixes, new items ★, fixed spots red, 12 nodes at most |
| Before/after | A sequence diagram, only when behaviour changes over time: sync, gestures, animation; the before and after shape side by side, only when structure changes: who owns what, what calls what         |
| Confidence   | High, medium or low, and one line on why: how deep the review went, what ran live                                                                                                                     |
| Checked      | Two columns side by side: Verified, each claim with the evidence that shows it, and Not verified; a pending or skipped check sits under Not verified                                                  |
| Risk         | The blast radius in one line                                                                                                                                                                          |

Each part says what exists now, never the work that made it: no "added", "refactored" or "investigated". Plain words first: names of files and items appear only in the areas table and the map. A proof line appears only for a video, a preview or a measured number that exists; "tests pass" is no proof line.

The reader must understand the work deeply, not decide on it → use **grasp** skill. A verdict on whether the work is sound → use **judge** skill.
