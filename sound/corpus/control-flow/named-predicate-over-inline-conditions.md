Extract a predicate of 2+ conditions into a named function. The name reveals intent (`isEligible`), not implementation (`hasActiveStatusAndVerifiedEmail`).
_Avoid_: a compound boolean of 2+ clauses inline in an `if`/`?:`; a predicate name that stacks its own conditions with `And`/`Or`.
Detect: `&&`/`||` joining 2+ comparisons directly inside a conditional; or a boolean-returning name containing `And`/`Or` or a field name from its own body.
Not-when: a single self-evident condition (`if (!user)`).
Unbraids: what a decision means from the branch that acts on it.
Cross-ref: duplication-taxonomy-triage — the same predicate re-derived across files is a duplicated concept, that rule's territory.
