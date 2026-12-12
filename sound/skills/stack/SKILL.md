---
name: stack
description: Find a tool for each step this project still does by hand, and write the picks into CLAUDE.md under `## Tools` for you to review in the diff. Use when the project still does steps by hand that a tool could do.
---

Edit nothing except the project-root `CLAUDE.md`. Install nothing.

## Gaps

Read the manifests, scripts, CI, README hand-steps, and the goals in the instruction files. List each step a human still does by hand.

## Picks

1. Write your own pick for each gap from memory, one line each, before any search.
2. Use **router** skill to run **find** on every gap, each agent given the gap as its need, the project's current tool, and your memory pick.

## Write

Put one line per gap under `## Tools` in the project-root `CLAUDE.md`, in the working tree: create the file, or merge into the existing `## Tools` and keep its lines.

```text
<step>: use <owner/repo>; run <first command> first
```

A gap where `sound:find` names no tool gets no line.

The first command is the Run line **find** returned.

## Chat

Everything else goes in chat only: the output **find** returned for each gap.

End on what is now settled and what is still open.
