---
name: prior-art
description: Survey and critically inspect existing solutions in and around a problem space into a peer-ready input sheet. Use when starting a design without knowing what others already solved or broke.
---

More input, better output. Survey existing solutions in and around the stated problem — inside the codebase, across teams, in other products, or in literature — before designing.

1. Gather candidate solutions that address the same problem or an adjacent one. Prefer primary sources and falsifying probes over digested summaries.
2. Inspect each solution critically:
   - **What it solved** — the part of the problem it actually addressed.
   - **Deficits and tradeoffs** — what it broke, left unsolved, or made harder.
   - **Connections** — where solutions share a mechanism, fail for the same reason, or compose.
3. List **remaining unknowns** — what the survey could not settle, the question that resolves each, and who knows.

Hand back a peer-ready input sheet: a compact table or list of inspected solutions, connections, and open questions a teammate can scan without the session in the room.

Looking for an installable tool, library, CLI, or app for a concrete need → use **find** skill. Need to work the real problem in a model to see why it behaves as it does → use **dig** skill.

## The experiment

- **Better looks like**: design options cite concrete prior solutions and their deficits instead of starting from a blank page.
- **Graduates** to hope when three design cycles catch a known failure mode or reuse an existing mechanism from the input sheet.
- **Dies** when surveys turn into link dumps that no design decision references by 2027-01-30.
