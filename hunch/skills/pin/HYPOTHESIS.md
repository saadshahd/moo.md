With `pin`, when Claude writes the prompt or order for another agent, a task that does more than read gets a `## Pinned` block at the end: the card facts the task depends on, one bullet each, copied word for word, and a `Draft:` line with the link or path of a draft the user approved. A task that only reads or searches, such as a scout or an Explore agent, gets none, and neither does a session whose card has no facts yet. The block holds no question, idea, suggestion or summary. A card fact already names what lost and may quote the user's words, and the pin keeps that wording. There is no hook and no copy of the user's prompts: tend's card is the source, and a hook on tool calls would turn Claude Code's Code Mode off.

Graduate when the user says agents stopped losing what they meant. Kill if a pin carries a stale or wrong pick into work.

Re-measure with `bun hunch/skills/pin/eval.ts extract <folder>`, then `sample`, `run` and `score` on the same folder, with hand labels in `<folder>/labels.json`. The cases hold the user's words, so they stay out of the repo, at `~/.local/share/moo/evals/pin/` on the Mac that measured them.

## Field notes

### 2026-12-05 — founding, from the user's rethink of #168 with the Door

- Cases: 2,296 handoffs in 144 sessions (`Agent`, `Task` or `mcp__roundup__agent_spawn`, sidechains skipped) were made while the latest card held facts. 76 were replayed: each of 50 sessions' first case by a fixed hash order, plus up to 8 of each agent type that reads by design. I labelled 48 read-only and 28 not, by hand.
- Each replay is a clean-room `claude -p` run with the card, the user turn before the call and the call's agent type and description, never the original prompt. The run stops at its first `Agent` call, so the call is recorded and the agent never runs. A text-only replay would have overstated firing; this one did not need one.
- A script counted the three results, 76 runs, 73 with an `Agent` call:

| result | count |
|---|---|
| runs where the skill fired | 43 of 76 (read-only 21 of 48, others 22 of 28) |
| read-only cases that got a pin | 5 of 45 (target 0) |
| fact bullets not an exact match of a card fact | 0 of 84 (target 0) |

- The 5 read-only pins: a plugin read, a bundle audit, a check of Issues against decisions, a comment sweep, and a line count. The line count's replay turned into an edit because the user turn said "after your edit", so that pin was right for the task replayed. In the bundle audit and the Issue check, the pinned facts were the task's input.
- Pins on 19 of 28 handoffs that do more than read. How many of those facts the task depended on is unmeasured.
- Not measured: live firing in real sessions; a session whose card has no facts, which has no real case here because a case needs facts; the `Draft:` line, which no real case has until tend gains a `draft` key; whether an agent with a pin loses fewer things.
