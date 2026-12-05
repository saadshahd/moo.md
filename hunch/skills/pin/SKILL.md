---
name: pin
description: Pins the settled card facts a task depends on, word for word, and the link of the draft the user approved into the prompt for another agent. Use when writing the prompt or order for another agent, a Claude Code subagent (the Agent tool) or a roundup agent_spawn order.
---

A pin is the part of the session's card that one agent's task needs. It goes in that agent's prompt, so the agent starts with what the user settled.

No pin when the task only reads or searches, as a scout or an Explore agent does, or when the card has no facts yet. Write the prompt as usual.

Otherwise end the prompt with this block, in this shape:

```
## Pinned
- <fact>
Draft: <link or path>
```

- Source: the newest `facts` list in the conversation's card. One bullet per fact, only those the task depends on, copied word for word; a fact that names what lost or quotes the user keeps that wording.
- Draft line: only when the user approved a draft in this conversation; the link or path they approved. No approved draft, no line.
- Nothing else goes in the block: no question, idea, suggestion or summary, and no reworded fact.
