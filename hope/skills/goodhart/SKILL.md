---
name: goodhart
description: Pair a proxy metric with an opposing counter-metric and check how optimizing it breaks the real goal. Use when optimizing, ranking, targeting, or scoring against any proxy metric — human-watched or unsupervised.
---

Name the **real goal** apart from the **proxy metric** being optimized, then fill every row:

| Part | Holds |
| --- | --- |
| Real goal | The outcome you actually want, in plain words |
| Proxy | The single reading optimization pushes |
| Opposing counter-metric | A reading that moves the wrong way under the cheapest cheat and outranks the proxy |
| Cheat path | The lowest-effort way to raise the proxy while hurting the real goal (one-sided optimization, judge surface-gaming, masking failures, blind metric, or vacuous pass) |
| Outside check | What checks the real goal off the proxy — holdout, blind sample, or planted break — and when it runs |

Rules:
- No opposing counter-metric found → the proxy is unsafe to optimize alone; say so and stop.
- A proxy that stayed flat when you moved the thing it claims to measure is blind: replace it.
- If a run later games the pair, record the cheat and amend the pair before continuing.

Hand back the filled table and the stop or amend rule. Stop there.

The rule is fuzzy rather than gameable — two readers would score it differently → use **anchor** skill first (then return to pair it). You need a ruling on a past measurement rather than guarding future optimization → use **judge** skill.
