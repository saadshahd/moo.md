With `tend` on, the session's open questions and Claude's suggestions sit one click away above the prompt, its facts and consult's ideas one command away (`/facts`, `/ideas`), and what goes back to the model goes in the user's own words.

Graduate when it stays on for 10 real sessions with no part turned off and the user never scrolls back for something the band holds. Kill if the user turns it off, or a chip hides something they needed.

## Field notes

### 2026-09-22 — founding, from prototypes A–G

- No hotkeys: the user clicks.
- No reply fold: native focus mode (`/focus`, ctrl+o) already hides; ours duplicated it and re-folded on every turn.
- No hold: dropping a task notification stalls a skill waiting on its agent and leaves a "Prompt dropped by a hook" row no hook can hide.
- Fill, don't submit: a plugin-submitted prompt reaches the model as the plugin's, not the user's.
- No goal card: intent covers it.
- No changed-files chip: Claude Code already shows edits.
- No duplicate-peer drop: no duplicate reproduced; unmeasured.
- Watch never points at agent state (a scratchpad); only where a human looks.
- Solo's terminal draws neither image pixels nor OSC 8 links; `open` covers both.
- Skills: compose's plan becomes a chip, a run skill gets ✓ (seen at its Skill tool call or its slash command), and the next unrun one is the Tab suggestion.
- A card keeps each key from the newest block that has it, so clarify's card leaves compose's skills; `[]` clears a list.
- The engine's own prompt guess lands after the plan's next skill and replaced it; a `prompt.suggest` hook now keeps the plan's.
- Arrows: the engine's focus ring treats every arrow as next/previous, and a Button pressed inside a Client keeps keys from it. The band is a Client of plain text: clicks are hit-tested, left/right move along a row, up/down between rows. Keys reach it only after a click.
- Teammates stay `running` in `$.agent.list()`; their own turn ending marks them done (see below).

### 2026-09-22 — colour, focus, and a design panel (Tufte, Victor, Matuschak, Appleton)

- Colour carries state only, by theme key: the open chip blue, ✓ green, ● yellow; hover marks what takes a click.
- No API hands the keys back to the prompt; after a fill the band redraws under a new key and the keys return.
- Which skills ran and which questions got answers live in `$.store`: a reload wiped them.
- Kept: a chip carries one number (`facts 2`, `skills 1/2`); an agent's pane opens with what it was asked; a fact that settles a choice names what lost; watch says what should appear.
- Cut: agent sparklines and tool traces (Claude Code's agent view shows the work; motion is a push), a replaced spinner word (the engine's), a turn scrubber (a hidden mode), guess-before-read (a gate), a "yours" chip (the user's words are already their turns), a status-line trail (always on, repeats the skills chip), no border (the user chose the border), next-skill-only (the user asked for every skill), a memory chip (the user almost never opened it), an edit held until the card quoted the user (the user always typed "go" past it).
- Cut: provenance on hover (lighting the reply a fact came from): it sends the user scrolling back, the one thing the graduate bar forbids.

### 2026-09-22 — three rounds of simulated users (a first-timer, an expert) on real `/hope:compose` work

In control, 1–7, per round: first-timer 3 → 3 → 4, expert 3 → 4 → 5. Re-reading an agent: first-timer ease 6 → 1 → 5.

- Teammates are the agents compose starts; they stay `running` in `$.agent.list()`, so their own turn ending marks them done.
- Agents live in the pane only: `[ agents N ● ]` opens their list, each one a card (intent, outcome, watch, facts), its full report one click further.
- Every agent is asked to end on a card; facts are what the user carries forward, never paths or tool steps. Places read by name, open by path.
- A card already shown stays current: each prompt of the user's asks the model for the keys that turn changed.
- Keys: typing on the band or pane goes on to the prompt; Enter acts only after the arrows moved, else hands the keys back; a pane reopens without them.
- A card stays in the band's box while it wraps to a few lines at the reading measure (`BOX_LINES`, `MEASURE`); longer, it opens in the pane.
- Source files open in the editor (`code -g`), the rest with `open`.
- Cut: a standing agents row (the user: "agents should exist as a pane only"); the full report inline (card-sized, plain); uppercase and coloured buttons (Norman, Wathan and Jev agreed: brackets are the sign, colour means state).
- The band grows upward: a card opens above its chips, so the chips never move under the pointer (`▴` marks the open one). The transcript can still move above them while a turn streams.

### 2026-10-28 — slimmed to what the user uses

- Cut: the intent, shape, watch, agents, smooth and skills chips (the user almost never used them), and with them the agent cards, the agent-return ask, the file pane and the next-skill Tab hint. smooth still runs nightly; its fixes read as `smooth/<date>` branches.
- Facts and ideas leave the band: Claude still writes them in the card, and `/facts` and `/ideas` open them in the pane.

### 2026-12-05 — the card's `draft` key and facts that quote the user, replayed on real turns

- Cases: 542 turns in 371 sessions had a fact-card skill asked for a card and answered with a card that held facts. `skills/tend/eval.ts` sampled each session's first case, 40 sessions in a fixed hash order, and replayed each case twice in a clean-room `claude -p` run on `claude-opus-5-5` (the machine's default, not the model that wrote the originals): once with the ask as it stood (492 characters), once with the new one (652, 160 more). The run got the session's user turns and the ask, no skills and never the original reply. I stopped it at 32 of the 40 cases with both runs, because the runs were slow and spent the user's quota.
- A script counted:

| | before | after |
|---|---|---|
| runs with facts | 27 of 32 | 27 of 32 |
| facts | 77 (2.9 per card) | 71 (2.6 per card) |
| median fact length | 113 characters | 117 characters |
| facts holding a quoted span | 1 | 13 |
| quoted spans not verbatim in the user turns | 0 of 1 | 0 of 15 |
| cards with a `draft` key | 0 | 0 |

- A quoted span is text in double quotes inside a fact; verbatim means found in the session's user turns after folding whitespace, case kept. Curly versus straight quote marks inside a span are not folded.
- Not measured: any `draft` value, since no replay wrote one, so whether the model puts only an approved draft there is open; whether a fact quotes where it should (only whether a quote is real); the 8 sampled cases never replayed; live sessions. A replay has no skill text and no earlier replies, so it understates what a real turn knows.

### 2026-12-07 — the redraw on every text an agent writes for a person (#172), measured on 100 real texts

- Built: at turn end tend redraws each Pad, Todo, Markdown doc, commit message and Issue or PR body file the turn wrote, side by side, each capped by the session's longest wait (`/redraw <seconds>`, `/redraw off`; defaults `redrawMaxWaitSec` 60, `redrawOff` false). A Pad or Todo is written back by the hook when it did not change since the read; a doc is edited in place; an unpushed commit is amended; an Issue or PR body is left to the agent, who gets the `gh` command on its next prompt. No tool hook is added: the turn's tool calls are read from the session at `turn.complete`, inner Code Mode calls included.
- Cases: 100 real texts from this Mac, each over 160 characters of prose: 4 Pads, 11 Todos, 28 commit messages, 28 Issue and PR bodies, 29 doc sections. 78 were redrawn and 22 stayed as written (the redraw saved nothing or lost a token).
- Sonnet judged every redrawn text against its original, blind, and named what a reader acting on the short form alone would get wrong. First pass: 69 of 78 flagged, mostly "none" in the same line. After dropping drops whose own consequence reads "none", "minor" or "not a real drop": 34 of 100 texts dropped a point (commit 4 of 28, doc 10 of 29, Issue and PR 12 of 28, Pad 1 of 4, Todo 7 of 11). The bar was 8. It is not met.
- Median seconds the agent waits, by kind: Todo 15.5, Pad 26.9 (3 redrawn), commit 13.6, Issue and PR 19.8, doc 15.5; the slowest of 100 took 69 s.
- Not measured: a human or Opus read of the 34; replies, which keep today's path and its 8 of 100 from 2026-11-17; the write-back to a live roundup Pad.
- The judge is a Sonnet reading with a filter I wrote, so 34 is a rate with unknown error. The 2026-11-17 number used two Opus readers and a settled split, which this budget did not allow.

### 2026-12-07 — each kind of text redrawn under its own rule, turned on by its fresh rate (#172, round 2)

- Rule: tend's reply rule is untouched; Pad, Todo, doc, commit and Issue or PR text each take a kind entry in `TEXT_RULES` (`textKinds.ts`) that feeds one shared ask: cut wording only, keep every point that changes what the reader does, keep the text's mood, keep every id, hash and cross-reference. One Haiku pass after the Sonnet cover list.
- Calibration: 30 real reply and short-form pairs from this week, same batched Sonnet judge and filter: 8 of 30 dropped a point (26.7%). That rate is the bar per kind.
- Tuning on 24 of the earlier 100 (the flagged ones): 7 of 21 dropped a point; two causes were real (ids and cross-references cut as noise), fixed in the rule; the 5 reruns dropped 0.
- Fresh 50 not tuned on: Pad 0 of 3, commit 1 of 13 (7.7%), Issue and PR 0 of 14, doc 0 of 12, Todo 0 of 0 (all 6 stayed as written, no pass shortened them). 42 judged in all.
- Ship: Pad, commit, Issue and PR, doc on by default; Todo off by default, since no fresh Todo was redrawn.
- Weak: n is 3 to 14 per kind, so a rate of 0 does not show a rate under 26.7%; the judge is Sonnet with my filter, batched 5 pairs per call.
