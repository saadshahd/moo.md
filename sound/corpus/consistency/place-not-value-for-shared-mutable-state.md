A value that is read in one place and written in another over time is a **place**, and a place needs a story for who wrote it last and when — model it explicitly.
_Avoid_: `let`/mutable module-level objects that outlive a single request or render.
Detect: a mutable binding whose reads and writes are separated by an `await`, an event handler boundary, or a different file.
Not-when: the mutation is local to a single synchronous function body and never observed from outside it.
Unbraids: a value from the time it was read.
Cross-ref: pure-updates-isolated-io — the "return a new tree" invariant this rule supplies the why for.
