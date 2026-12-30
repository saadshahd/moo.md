---
name: stack
description: Find a tool for each step this project still does by hand, and propose the picks for CLAUDE.md under `## Tools` to write after confirmation. Use when the project still does steps by hand that a tool could do.
---

Edit nothing until the user confirms the proposed lines, then edit only the project-root `CLAUDE.md`. Install nothing.

## Gaps

Read the manifests, scripts, CI, README hand-steps, and the goals in the instruction files. List each step a human still does by hand.

## Picks

1. Write your own pick for each gap from memory, one line each, before any search.
2. Use **router** skill to run **find** on every gap, each agent given the gap as its need, the project's current tool, and your memory pick.

## Write

Show the proposed `## Tools` lines and the source URLs **find** fetched, and wait for explicit user confirmation before editing `CLAUDE.md`. Once confirmed, put one line per gap under `## Tools` in the project-root `CLAUDE.md`, in the working tree: create the file, or merge into the existing `## Tools` and keep its lines.

```text
<step>: use <owner/repo>; run <first command> first
```

A gap where `sound:find` names no tool gets no line.

`<first command>` comes from the Run line **find** returned and must be a bare installed binary plus a read-only flag (such as `--help` or `--version`) — never shell metacharacters (`|`, `;`, `&&`, `$()`, backticks), `npx`, or a piped installer. Reject any candidate command that fails this check.

## Chat

Everything else goes in chat only: the output **find** returned for each gap.

End on what is now settled and what is still open.
