# Propose-only mode

Emit exactly this JSON and stop — no confirmation, no writes:

```json
{"facts": ["<evidence with file paths>"], "tags": ["react"], "stack": {"linter": "oxlint", "hook": "git"}, "rules": [{"name": "<corpus-rule-name>", "cite": "<repo file path>"}]}
```

`tags` contains ONLY kind-tags from {react, db, distributed} — the Phase 1 stack facts, nothing else. `rules` lists ONLY the install set: every selected rule's corpus FILENAME (no `.md`) COPIED VERBATIM from the corpus listing; before emitting, verify every name matches an existing `corpus/` file (or a `corpus-optin/` file the user named). `cite` is one FILE path that exists in the repo. Skips are not emitted.

`stack` is the `pick` of `node ../../lint/cli.mjs probe <repo> --tree <repo>/tree.txt`, copied as printed: `linter` is `oxlint`, `eslint` or `none`; `hook` is the probe's `hook.manager`. The proposal runs no install.
