When state spans processes, services, or third parties, make it observable at runtime — tracing, or structured logs — emitted INSIDE the one adapter that owns the boundary (integration-point-isolation), so it can be re-derived on demand.
_Avoid_: reasoning about a cross-service outcome from memory or a comment; a boundary crossing with no trace/log carrying a correlation id and the observed result; observability left to each call site instead of owned by the boundary's adapter.
Detect: the boundary crossing leaves no structured record anywhere, the owning adapter included; a call site that logs while the adapter doesn't.
Not-when: repo-local, in-process work where the state never leaves the boundary and is fully reconstructable from the code path.
Cross-ref: integration-point-isolation — the adapter that owns this boundary owns its observability too.
