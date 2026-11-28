# Re-runs (reconcile, never overwrite)

Existing `.claude/sound/` files — prior setup, hand-written, or evolved — are user-owned; reconcile by reading. Older installs may carry project-tuned code examples and users may add their own snippets, so compare PROSE ONLY: content minus any frontmatter and fenced code blocks, whitespace-normalized.

- **Existing file, no same-named corpus rule** → local taste. Leave untouched; mention it was preserved.
- **Selected corpus rule, no existing file** → propose as an addition. Every re-run re-derives tags and re-runs selection fresh.
- **Both exist, prose identical** → in-sync. Leave untouched.
- **Both exist, prose differs** → you cannot tell whether the user evolved it or the corpus moved; show the prose diff and ask: keep theirs, take the corpus version, or keep both (theirs renamed as a local rule).

- **Check file (`<rule-name>.check.mjs`)** → compare the WHOLE file against the corpus copy, not prose. Identical → in-sync. Differs → show the diff and ask keep theirs, take the corpus version, or keep both. Pass the answer as `--resolve <rule-name>=theirs|corpus|both`; `both` moves theirs to `<rule-name>.local.check.mjs`, unwired. Without an answer the install returns a `conflict` row and writes nothing for that rule.

Present the whole reconciliation as ONE compact proposal (additions / updates / preserved); write only what the user confirms.
