With owed steps on, a card that ends a turn lists the skills the work still owes, each with when it runs. tend drops a step once its skill loads after that card, and names the rest to Claude beside each of the user's own prompts: "The card still owes /hope:deepen (before the work order), then /hope:readback (on the work order); run each with the Skill tool when its condition holds, …". A later card's `steps` replaces the list, and `[]` clears it. A compaction replays only the steps still owed, and `/steps` shows them. No model call: the card Claude wrote, the session's commands and the skill rows the conversation holds.

Graduate when, over the next 20 card answers in real sessions whose card listed steps, Claude runs a listed step in the turn the answer starts in at least 17, and the user never calls a step the line made run unwanted. Kill if 8 or fewer of those 20 run one, or the user calls such a run unwanted twice.

## Field notes

### 2026-12-06 — founding, from the intent loop's transcripts

| the pause | build asks that went on to a later step |
|---|---|
| a question answered inside the turn | 24 of 35 |
| a card that ends the turn | 5 of 16 |

- Cases: build asks where intent loaded, 2026-11-19 to 2026-12-05. A later step is deepen, a work order or readback. From 2026-09-24 the counts are 66 of 163 inside the turn and 17 of 116 after a card.
- The card's answer arrives as the user's next prompt ("q1: …"), and Claude takes it as go-ahead to build. 85 card answers stalled from 2026-09-24 on; deepen had run before the card in only 13 of them.
- compose's plan reached a later turn in none of 71 runs. Its plan now goes in `steps`; compose's text is unchanged.
- The same kind of line already works for skills the user types: 24 of about 27 named beside the prompt ran, against 15 of 22 before named skills existed.
- The skills chip tend cut on 2026-10-28 showed compose's plan to the user, who almost never opened it. `steps` speaks to Claude; the user sees the list only on `/steps`, their pick: "Folded away, one step from view".
- Not built: a turn the user stops keeps the steps, and a step skipped inside one turn, before any card, goes unseen.
- Also to count: how many intent and compose cards list steps at all. Claude writes the list, so a card without one leaves the loop as broken as before.
