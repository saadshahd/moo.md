---
name: stress-test
description: Check a built solution back against the original stated problem across edge, worst-case, and multi-team scenarios. Use when implementation is done and needs testing against the real problem, not just shipped features.
---

Check the built result against the original stated problem, not merely whether the shipped features work. Machine-gate passes prove checks ran, not that the stated problem is solved or that the team still holds the shape.

1. **Problem fit** — verify the solution actually solves the stated problem rather than working around or avoiding it.
2. **Worst, edge, and multi-team cases** — test extreme inputs, failure paths, cross-team boundaries, seeded replay for concurrency races, and interleaved before/after runs for speed or memory regressions.
3. **New problems introduced** — hunt complexity, coupling, operational burden, or user confusion the solution itself created.

Where a claim about behavior needs a cited ruling on the real thing, use **judge** skill. Where hidden assumptions in the built shape could fail quietly later, use **premortem** skill. Where the whole approach looks overbuilt against a simpler alternative, use **rival** skill.

Hand back a peer-ready verdict: whether the original problem is solved (with cited evidence), what broke under stress, and any new problems introduced.

Nothing is built yet → use **concept-review** or **premortem** skill instead.

## The experiment

- **Better looks like**: post-build checks catch problem-avoidance and newly introduced failure modes before release.
- **Graduates** to hope when three builds uncover a gap between "features work" and "problem solved" that changes what ships.
- **Dies** when it only repeats existing unit test results by 2027-01-30.
