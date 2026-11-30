Retry/backoff/dead-letter behavior for a queue job is declared as data consumed by the queue's own supervisor, never as a hand-rolled retry loop with an internal try/catch. The job body lets an unenumerated failure escape to the supervisor — that escape is legal precisely because it is the unit-boundary crash of error-handling-two-regimes.
_Avoid_: `for`/`while` retry loops with `try/catch` and manual `sleep` inside business-logic functions.
Detect: a retry counter and a sleep/backoff computation living inside a handler function's own body, rather than in the queue's job configuration.
Not-when: no external queue/supervisor exists.
Unbraids: the retry policy from the job body.
Cross-ref: fail-fast-over-fail-slow — same anti-pattern (hand-rolled retry loop), opposite regime: on the request path, breaker-reject fast.
