---
name: tradeoffs
description: Compare two or more real designs. Use when shaping a design with only one option or an unexamined comparison.
---

Refuse single-option design; generate at least one distinct alternative first.

1. Express each candidate in whatever shape shows its mechanics clearly — prose, data flow, code sketch, or **sketch** skill. Never force UML, a requirements list, or a mockup. Use **draft** skill when a candidate needs a concrete shape to react to.
2. For each candidate, state:
   - **Attributes** — what it gives you against the constraints.
   - **Deficits** — what it gives up, complicates, or leaves brittle.
   - **Internal problems** — flaws *inside* the candidate (edge cases, failure modes, coordination cost), solved or bounded before comparing.
3. Where a tradeoff looks forced, use **dissolve** skill. Where expert lenses sharpen the choice, use **consult** skill.
4. List **unknowns** — what still blocks picking, its resolving question, and who knows.

Hand back the candidates side by side so a peer can scan them cold.

Only one approach is physically or policy-possible and the work is to execute it → state that limit and stop.

## The experiment

- **Better looks like**: peers compare real alternatives with named deficits instead of rubber-stamping a single pre-chosen design.
- **Graduates** to hope when three designs surface a second option or an internal flaw that changes the chosen direction.
- **Dies** when the second option is routinely a strawman by 2027-01-30.
