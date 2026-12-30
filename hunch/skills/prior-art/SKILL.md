---
name: prior-art
description: Survey existing solutions before designing. Use when starting a design without knowing what others solved or broke.
---

Survey existing solutions inside the codebase, across teams, in other products, or in literature before designing.

1. Gather candidate solutions for the same or an adjacent problem. Prefer primary sources and falsifying probes over digested summaries.
2. Inspect each candidate:
   - **What it solved** — the part of the problem it actually addressed.
   - **Deficits and tradeoffs** — what it broke, left unsolved, or made harder.
   - **Connections** — shared mechanisms, shared failures, or ways they compose.
3. List **remaining unknowns** — what the survey left open, its resolving question, and who knows.

Hand back a compact table or list a peer can scan cold.

Looking for an installable tool, library, CLI, or app for a concrete need → use **find** skill. Need to work the real problem in a model to see why it behaves as it does → use **dig** skill.

## The experiment

- **Better looks like**: design options cite concrete prior solutions and their deficits instead of starting from a blank page.
- **Graduates** to hope when three design cycles catch a known failure mode or reuse an existing mechanism from the input sheet.
- **Dies** when surveys turn into link dumps that no design decision references by 2027-01-30.
