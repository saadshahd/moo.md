---
name: hammock
description: Work a hard engineering problem from framing to a design that survives attack.
---

Use **compose** skill on the problem or build, skipping any stage or move that does not apply. Keep framing, prior art, tradeoffs, concept review, and the mental model human-held; use machines for implementation, blinded review, and deterministic gates — skip line-by-line diff reading only when a gate proves behavior, never comprehension of the shape.

### New

- **intent** — the ask leaves out who uses it, what changes for them, or what done looks like
- **problem** — the ask arrives as a feature list or stakeholder-specified solution
- **reframe** — the stated framing makes every option lose or names a step instead of its outcome
- **regime** — how to act is unclear between applying a recipe, analyzing, probing, or stabilizing

### Discovery

- **freeze** — the work depends on live system state or a moving repo tree
- **prior-art** — existing solutions have not been surveyed
- **dig** — answers keep coming without a why
- **isolate** — an observed failure has competing explanations
- **explain** — a settled fact or mechanism is missing before options can be weighed

### Design

- **shape** — the problem is clear and more than one technical path remains
- **tradeoffs** — candidate solutions need comparing side by side
- **draft** — a candidate needs a concrete shape to react to before choosing
- **sketch** — structure, flow, or a comparison shows faster as a drawing than in prose
- **dissolve** — a tradeoff looks forced
- **consult** — expert lenses would sharpen a choice or surface blind spots
- **statechart** — a stateful flow or protocol needs its rules checked over every event order

### Concept Review

- **concept-review** — peers must align on the approach before code is written
- **interrogate** — a chosen decision stands undefended
- **readback** — text or a review card must be checked by a cold reader who never saw the session
- **say** — a message, pitch, or note for peers needs its point and shape tightened
- **land** — an audience must work through an idea until one thing stays with them

### Implementation

- **router** — work splits into independent pieces that subagents can carry and verify
- **pin** — a delegated prompt must carry settled facts word for word
- **target** — machine-verified or unsupervised work needs a deterministic gate, exact-commit bisect, and a bar before running
- **goodhart** — a proxy like velocity, commit count, or pass rate is about to be optimized
- **raise** — a rule or recurring mistake can be enforced in code, types, or tests

### Code review

- **walk** — a diff, commit, or pull request needs a step-by-step walkthrough
- **sound:review** — a staged diff or commit range needs a blinded soundness review against taste rules (no self-review; block only on live repros, 1–2 rounds max)
- **brief** — finished commits need a ten-second decision summary for someone who did not watch them built
- **learn** — the engineer needs to test their own grasp of a change until they can explain it
- **held-check** — a comprehension run is ending and needs a one-line verdict on what held

### Done

- **stress-test** — the built result needs checking back against the original stated problem, measured before/after outcomes, worst cases, and new problems introduced
- **premortem** — an unshipped or newly built plan has unchecked assumptions
- **judge** — a claim about the result needs one cited, committed verdict
- **rival** — a built solution needs testing against the cheapest alternative on one real task
- **ablate** — one rule or part is in doubt and needs measuring by removal

Run **problem** before **tradeoffs**.
