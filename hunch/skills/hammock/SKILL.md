---
name: hammock
description: Guide solo thinking from problem framing through concept review and stress-testing with peer-ready output. Use when working through a non-trivial engineering problem alone with AI, typed as /hammock followed by the ask.
---

Use **compose** skill on the problem or build, across optional stages (`New -> Discovery -> Design -> Concept Review -> Implementation -> Code review -> Done`), skipping any stage or move that does not apply. Humans hold problem framing, prior art, tradeoffs, concept review, and the mental model; machines verify implementation, blinded review, and deterministic gates where applicable — skip line-by-line diff reading only when a gate proves behavior, never comprehension of the shape:

### New

- **intent** — the ask leaves out who uses it, what changes for them, or what done looks like
- **problem** — the ask arrives as a feature list or stakeholder-specified solution and needs a peer-ready problem statement
- **reframe** — the stated framing makes every option lose or names a step instead of its outcome
- **regime** — how to act is unclear between applying a recipe, analyzing, probing, or stabilizing

### Discovery

- **freeze** — the work depends on live system state or a moving repo tree that needs a pinned snapshot
- **prior-art** — existing solutions in or around the problem space have not been surveyed for what they solved and broke
- **dig** — answers keep coming without a why and need a working representation of the real problem
- **isolate** — an observed failure has competing explanations that must be separated
- **explain** — a settled fact or mechanism is missing before options can be weighed

### Design

- **shape** — the problem is clear and more than one technical path remains
- **tradeoffs** — candidate solutions need side-by-side attributes, deficits, internal problem-hunting, and open questions
- **draft** — a candidate needs a concrete shape to react to before choosing
- **sketch** — structure, flow, or a comparison shows faster as a drawing than in prose
- **dissolve** — a tradeoff looks forced and a design might keep both sides
- **consult** — expert lenses would sharpen a choice or surface blind spots
- **statechart** — a stateful flow or protocol needs its rules checked over every event order

### Concept Review

- **concept-review** — a pre-code peer review card is needed before building
- **interrogate** — a chosen decision stands undefended and needs pressure-testing
- **readback** — text or a review card must be checked by a cold reader who never saw the session
- **say** — a message, pitch, or note for peers needs its point and shape tightened
- **land** — an audience must work through an idea until one thing stays with them

### Implementation

- **router** — work splits into independent pieces that subagents can carry and verify
- **pin** — a delegated prompt must carry settled facts word for word
- **target** — machine-verified or unsupervised work needs a deterministic gate, exact-commit bisect, and a bar before running
- **goodhart** — a proxy like velocity, commit count, or pass rate needs an opposing counter-metric before optimizing
- **raise** — a rule or recurring mistake can be enforced in code, types, or tests so skills hold only durable judgment

### Code review

- **walk** — a diff, commit, or pull request needs a step-by-step walkthrough
- **sound:review** — a staged diff or commit range needs a blinded soundness review against taste rules (no self-review; block only on live repros, 1–2 rounds max)
- **brief** — finished commits need a ten-second decision summary for someone who did not watch them built
- **learn** — the engineer needs to test their own grasp of a change until they can explain it
- **held-check** — a comprehension run is ending and needs a one-line verdict on what held

### Done

- **stress-test** — the built result needs checking back against the original stated problem, measured before/after outcomes, worst cases, and new problems introduced
- **premortem** — an unshipped or newly built plan has unchecked assumptions that could fail quietly
- **judge** — a claim about the result needs one cited, committed verdict
- **rival** — a built solution needs testing against the cheapest alternative on one real task
- **ablate** — one rule or part is in doubt and needs measuring by removal

Skip any stage or move that does not apply; run **problem** before **tradeoffs** when the ask arrived as a feature list, and **concept-review** before writing code when peers must align first.

## The experiment

- **Better looks like**: a solo engineer moves from a vague or solution-first ask to peer-ready artifacts without rigid ceremony or skipped thinking.
- **Graduates** to hope when three engineers use it end-to-end on real changes and skip moves cleanly without breaking flow.
- **Dies** when people either follow every stage as a checklist or ignore it for individual moves by 2027-01-30.
