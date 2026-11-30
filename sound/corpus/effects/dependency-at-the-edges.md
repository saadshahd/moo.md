Every source of impurity — nondeterminism (clock, random, id, network), storage, config, env, stateful singletons — has exactly ONE owning module behind a typed surface, wired once at the composition root. A pure function that needs the current time takes it as a parameter.
_Avoid_: `new Date()`, `Date.now()`, `Math.random()`, `crypto.randomUUID()`, `localStorage`, `process.env`, or a mutable singleton read mid-business-logic instead of injected; impure work — a server start, connection open, or handler registration — executed at module top level on import rather than in bootstrap.
Detect: grep call sites (outside the one owning module and the composition root) for `new Date(`, `Date.now(`, `Math.random(`, `localStorage`, `process.env`.
Not-when: the composition root itself, or the single module that owns and wraps the impure capability behind its typed surface.
Unbraids: logic from the clock, randomness, storage and config it reads.
Cross-ref: replicated-state-is-a-deterministic-fold — in [distributed] replay, an inlined clock is a divergence bug.
