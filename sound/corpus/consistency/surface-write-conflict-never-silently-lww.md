Concurrent writes to the same key with last-write-wins silently discard a user's data — detect concurrency with a version/etag and either reject the stale write as a typed error or merge.
_Avoid_: unconditional `put`/`update` on shared keys, resolving overwrites by clock, swallowing the losing write
Detect: a write to a shared key that does not carry the version it read from — no compare-and-set, no conflict branch
Not-when: the key has a single writer, or the datatype is a CRDT whose merge is provably conflict-free
