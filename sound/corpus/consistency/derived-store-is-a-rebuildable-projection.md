A cache, search index, or denormalized table is a projection of an authoritative source — every write flows to the source first, and the projection MUST be droppable and rebuildable from it.
_Avoid_: no rebuild path from source
Detect: a write path whose sole durable target is a derived store, or business logic reading a cache/index as ground truth with no authoritative source behind it; or a stored value that should change when its inputs change later — it is derived: compute it, or project it rebuildably
Not-when: the store IS the system of record (no upstream source it projects from); the value must stay fixed when its inputs change later (the price on a past receipt) — a historical fact is source, stored
