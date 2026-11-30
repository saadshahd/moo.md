An update to a shared state tree returns a NEW tree, and the IO that triggered it lives at the edge, never threaded into the update. The named-optic/lens MECHANISM is project-idiom-gated: where optics are already the house style, reach for a named optic at nested or multi-field updates; where they are not, plain spread updates satisfy the same invariant.
_Avoid_: assigning into a field of a shared state tree; `await`/`fetch`/`db.*`/logging inside an update function instead of at the calling edge.
Detect: an update function that assigns to a property of its input tree, or that performs IO in its body.
Not-when: the value is genuinely local and un-shared — an ordinary local mutation before it escapes is fine.
Unbraids: the state update from the IO that triggered it.
Cross-ref: place-not-value-for-shared-mutable-state — why the invariant exists; no-mutable-shared-return — the same discipline at a function's return boundary.
