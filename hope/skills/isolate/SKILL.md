---
name: isolate
description: Separate true cause from coincidence before declaring why an observed failure or change happened. Use when an observed symptom has competing explanations, observational data, or a guessed cause — not when a clean repro already points to the failing line.
---

State the **symptom** apart from any guessed cause, then run the three gates in order:

1. **IS / IS-NOT contrast** — fill only facts observed in reach:

| Dimension | IS (affected) | IS-NOT (unaffected) | Distinction |
| --- | --- | --- | --- |
| What | | | |
| Where | | | |
| When | | | |
| Extent | | | |

2. **Causal check** — before naming any candidate cause that survives IS / IS-NOT, rule out each:
   - **Confounder:** a third change (deploy, campaign, outage, load, holiday) drives both.
   - **Reverse causation:** the effect caused the supposed cause.
   - **Selection or denominator bias:** sampling, filtering, retries, or tracking changed who is counted.
3. **Intervention** — test the top surviving candidate with one controlled change (toggle, revert, replay, or single-variable repro) and observe the symptom move.

Rules:
- Stop at the first gate that eliminates a candidate; never treat timing order or plausibility as proof.
- If no intervention is possible in reach, label the cause **correlational / unproven** and name the one observation or experiment that would separate the survivors.

Hand back the IS / IS-NOT table, each ruled-out alternative with what eliminated it, and the isolated cause (or unproven gap). Stop there.

A clean repro already pins the failing line → fix it; no isolation needed. You lack a mental model of how the system itself works → use **dig** skill. The goal hasn't failed yet — you want pre-ship failure assumptions → use **premortem** skill.
