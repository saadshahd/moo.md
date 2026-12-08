With asks on, Claude keeps each ask the user sends in the card's `asks`, `[{"said","where","proof"}]`, in the user's words, with where it stands, until a link, PR, Issue or path shows it done. roundup reads the last card block holding an `asks` key from a Stop's last message and shows the open ones on the Rail row (roundup-app/roundup#8666). The band shows no asks (#169, item 4). The rule rides the first prompt of every session, skill or none, and again after a compaction drops it. A project's open asks are saved when a turn ends and named to Claude once per conversation in a later session, until a card gives their proof. No model call: tend cuts `said` to 120 characters and nothing else in the card.

Graduate when the user stops checking on earlier asks ("did you land?", "is try 3 ready yet?"): at most one such check a day over 10 days of use, against six on 2026-12-05. Kill if the card lists an ask the user never made, or marks one done that is not.

## Field notes

### 2026-12-06 — founding, from the prompts of 2026-12-05

| sessions | prompts the user typed | checks on an earlier ask |
|---|---|---|
| 10 that wrote a card | 52 | 1 |
| 11 that wrote none | 49 | 2 |

- Half the prompts, and 2 of the 3 checks, came in sessions where no skill asked for a card. So the rule rides every session, not only a card skill's.

### 2026-12-08 — Sonnet replay of the rule on real past turns

Method: 19 windows of 3 consecutive turns (the user's texts exact, Claude's replies cut to 1,200 characters) from ~/.claude/projects, 2026-11-20 on: 2 holding a peer's `Follow this instruction:`, 3 a `q1:` answer, the rest drawn at random (seed 169, one per session). Sonnet (`claude -p --model sonnet`, no tools, hooks and MCP off) got the rule and the window with no earlier card, and wrote the card its last reply ends with. I labelled which of the user's texts were asks still open at the window's end. Case 11 is out: its replies belong to other prompts, so no label holds. 18 cases, one run each. The label is the author's, not the user's.

| Count | Result |
|---|---|
| Open asks the windows held | 12 |
| Recorded, in the user's words | 9 of 12 (missed: one ask of two in one window, both asks of another window, which got NONE) |
| Asks listed in all | 13 |
| Listed, the user never made (kill condition) | 1: a pasted terminal error taken for an ask |
| Listed, finished in the reply that answered them | 3 (two questions answered in the same turn; one `use the figure, route A` with an invented `yours:` line) |
| Not word for word | 1 (a misquote, `forma` for `format and design`); no invented ask |
| Marked done without real proof | 0: every `proof` was empty, so no ask was marked done |
| Peer messages and `q1:` answers listed | 0 of 5 windows that held them |

- The kill condition fired once in 13 (8%) on 18 cases: not a pass. The replay shows no closing: no window held an ask closed by a link, so `proof` is untested.
- A single run on a model-written output is a rate, not a guarantee; the sample is 18 windows.
- Gaps, not built: two sessions in one folder save the project's open asks in turn, so the later turn overwrites the other's list; a `said` taken from a peer's text or a skill's body is not checked against the user's words; a reply that finishes an ask in the same turn still lists it in 3 of 13 listings.
- To measure: whether Claude keeps the rule late in a long session; the user's checks on earlier asks over 10 days.
