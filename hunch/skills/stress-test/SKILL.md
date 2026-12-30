---
name: stress-test
description: Stress-test a build against its stated problem. Use when implementation is done and needs testing beyond shipped features.
---

Test the built result against the stated problem, not the feature list. Machine-gate passes prove checks ran, not that the problem is solved or that the team holds the shape.

1. **Problem fit** — verify it solves the stated problem instead of working around or avoiding it.
2. **Worst, edge, and multi-team cases** — test extreme inputs, failure paths, cross-team boundaries, seeded replay for concurrency races, and interleaved before/after runs for speed or memory regressions.
3. **New problems introduced** — hunt complexity, coupling, operational burden, or confusion the solution created.

Use **judge** skill for cited rulings on real behavior, **premortem** skill for quiet future failures, and **rival** skill if a simpler alternative could replace it.

Hand back a verdict a peer can scan cold: problem solved or not (cited), what broke under stress, and new problems introduced.

Nothing is built yet → use **concept-review** or **premortem** skill instead.

## The experiment

- **Better looks like**: post-build checks catch problem-avoidance and newly introduced failure modes before release.
- **Graduates** to hope when three builds uncover a gap between "features work" and "problem solved" that changes what ships.
- **Dies** when it only repeats existing unit test results by 2027-01-30.
