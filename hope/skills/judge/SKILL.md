---
name: judge
description: One committed verdict on something that exists, cited. Use when something exists and a claim about it needs a verdict.
---

Rule on the claim, where you can examine the thing itself, in place. Where a deciding fact is about what code does, prove it by running the real code: a script or test that fails loud if the fact is false. Universal claims (`always`, `never`, `every`) need a proof, verifier, or counterexample search, and newly written checks must fail on a planted break (replay against the real artifact if model-based). Label mixed claims by kind: invariant, empirical rate (needs repeats), or value (human choice unless cheap to undo). A claim that rests on a performance number → vet the number by `perf-number.md` first. A claim that X caused Y → isolate the cause first (use **isolate** skill) unless a single-variable intervention or direct deterministic trace is already in hand. A claim that something is absent — "all passed", "none found" — states how many were checked; zero checked fails it. "Exists" is not "live". A claim that something can't be done → name who says so: docs, an error, an agent's assumption or folklore. Then find the line that enforces the limit, in the wrapper or API you call before the layer under it; a limit only the wrapper enforces binds only the wrapper.

Decide by your own standard, whatever answer the user seems to hope for. Commit to one verdict; no "it depends", no balanced survey. Prefer the verdict cheapest to check over the one safest to say.

Hand back the verdict in one sentence, said once. Under it, one line for each of the one or two facts that decide it, as file:line, quote, number or what a run printed; a fact about code you could not run is marked unproven. No labels.

Nothing to examine yet → use **draft** skill. Understanding wanted rather than a ruling → use **explain** skill. The user has committed to it and its decisions stand undefended → use **interrogate** skill.
