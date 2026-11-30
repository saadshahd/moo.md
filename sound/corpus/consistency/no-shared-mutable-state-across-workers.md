Concurrent workers/handlers communicate only by passing immutable job payloads or published facts.
_Avoid_: `let`/module-level mutable counters, caches, or maps read and written by more than one concurrently-running handler.
Detect: a variable declared outside any single job's function scope that is mutated by handler code running concurrently for different jobs.
Not-when: the "shared" value is a read-only, immutably-replaced config loaded once at startup (composition root) — dependency-at-the-edges already covers that case.
Unbraids: each worker from every other worker's writes.
