---
name: pin
description: Pin settled facts and the approved draft into an agent's prompt.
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
- Draft line: the newest card's `draft` value, when it has one that is not empty. No `draft`, no line.
- Nothing else goes in the block: no question, idea, suggestion or summary, and no reworded fact.
