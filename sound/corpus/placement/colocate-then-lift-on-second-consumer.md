State starts in the component that owns the interaction; lift it only when a second component genuinely needs to read or drive it.
_Avoid_: single-consumer state placed in a parent, context provider, or global store "for future flexibility."
Detect: for each piece of lifted state, count actual current call sites that read or write it — if the count is one, it's mis-colocated.
Not-when: the state must survive the owning component's unmount (e.g. a wizard step surviving navigation).
Unbraids: a component's state from parents that never read it.
Cross-ref: abstraction-earns-existence — the general delete-vs-date ladder (count → dated trigger → deletion test); this rule is its [react] state instance.
