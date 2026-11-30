A function that reads more fields from another module's domain object than it uses of its own state belongs in that other module.
_Avoid_: a function in module A whose body's field accesses are majority-owned by module B's type.
Detect: count property accesses per source object inside a function body — if a foreign object's fields outnumber the function's own module's fields, that's envy; also watch for a function taking 2+ domain objects as params where only one is truly needed by the caller.
Not-when: the function is an explicit adapter/mapper whose entire job is translating between two domains (e.g., a DTO mapper) — envy is expected there.
Unbraids: a function's module from the shape of the type it reads.
Cross-ref: place-code-where-it-would-be-found — the placement rule this smell locates violations of. bounded-context-owns-its-type — same smell family, different move: when the mismatch is TYPE ownership (two contexts sharing one domain word), each context defines its own type and translates at the boundary.
