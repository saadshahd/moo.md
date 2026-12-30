---
name: tradeoffs
description: Compare two or more distinct candidate solutions with their attributes, deficits, internal problems, and open questions. Use when shaping a design and only one option or an unexamined comparison exists.
---

Refuse single-option design. A tradeoff requires at least two genuinely distinct candidate solutions; if only one exists, generate at least one real alternative first.

1. Express each candidate in whatever shape makes its mechanics clear — prose, data flow, code sketch, or **sketch** skill when structure or flow shows faster as a drawing. Never force UML, a requirements list, or a mockup. Use **draft** skill when a candidate needs a concrete shape to react to.
2. For each candidate, state:
   - **Attributes** — what it gives you and why it fits the constraints.
   - **Deficits** — what it gives up, complicates, or leaves brittle.
   - **Internal problems** — hunt the problems *inside* the candidate itself (edge cases, failure modes, coordination cost) and solve or bound them before comparing.
3. Where a tradeoff looks forced, use **dissolve** skill to check whether a design keeps both sides. Where expert lenses would sharpen the comparison, use **consult** skill.
4. List **unknowns** — what still needs an answer to pick between candidates, with a resolving question and who knows.

Hand back a peer-ready comparison card: candidates side by side with attributes, deficits, solved internal problems, and open questions.

Only one approach is physically or policy-possible and the work is to execute it → state that limit and stop.

## The experiment

- **Better looks like**: peers compare real alternatives with named deficits instead of rubber-stamping a single pre-chosen design.
- **Graduates** to hope when three designs surface a second option or an internal flaw that changes the chosen direction.
- **Dies** when the second option is routinely a strawman by 2027-01-30.
