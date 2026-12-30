---
name: concept-review
description: Assemble a pre-code peer review card from problem, options, chosen shape, and open questions, checked by a cold reader. Use when aligning peers on an approach before writing code.
---

Assemble a pre-code review artifact from what is settled so far, short enough for a peer to scan without the session in the room:

- **Stated problem** — one-line problem and binding constraints.
- **Options and tradeoffs** — the 2+ candidates considered, with attributes and deficits.
- **Chosen shape** — what is proposed and why it wins over the alternatives.
- **Unknowns and open questions** — unresolved items with owners and what each answer changes.

Check the card before handing it over:

1. Use **readback** skill on the card so a cold reader who never saw the session restates it; fix any wording they misread or guessed at.
2. Where a chosen decision stands undefended or rests on unexamined assumptions, use **interrogate** skill to record its defense or amend it.

Hand back the checked review card.

Code or commits already exist and need a post-build decision summary → use **brief** skill.

## The experiment

- **Better looks like**: a peer reads the card in two minutes and critiques the approach instead of asking what problem is being solved.
- **Graduates** to hope when three pre-code reviews catch an architectural flaw or missing constraint before implementation starts.
- **Dies** when teams skip it or turn the card into a long design doc by 2027-01-30.
