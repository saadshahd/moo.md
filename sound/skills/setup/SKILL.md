---
name: setup
description: Use when installing or refreshing sound taste rules in a project — an explicit "sound setup", starting work in a repo with no .claude/sound/, or a taste-not-defined nudge. Also use to re-run after a stack change (new framework, new package in a monorepo).
---

Corpus: `../../corpus/` relative to this SKILL.md, laid out as `<topic>/<rule>.md`: the directory is the rule's topic, the file is the pure rule body — no frontmatter, no metadata. Sibling `../../corpus-optin/` (same layout) holds opt-in rules.

## Phase 1 — Probe

Decide which kind-tags apply (`react`, `db`, `distributed`) — verified STACK FACTS that anchor Phase 2's per-rule judgment and are presented at Confirm.

Verify every hint at its USE sites in source before proposing a tag — deps can be dead weight, hoisted, or tooling-only. A client's config/wrapper file never clears a dep; search its use sites (`.publish(`, `.send(`, `.create(`…) before ruling a tag out. Read every `package.json` (root + workspaces) and workspace markers (`pnpm-workspace.yaml`, `turbo.json`) → hypotheses → verify each in source. Note TS / pure-JS / neither: it sets the TS-only veto (Phase 2) and the no-JS/TS abort (Failure modes).

| Tag | Fires on (verified usage) | Does NOT fire on |
|---|---|---|
| `react` | `.tsx`/`.jsx` files, JSX or react imports in real source | react in deps with zero usage; react-shaped tooling (ink absent too) |
| `db` | a db client or ORM imported in source, whichever one; `redis-as-store`; EMBEDDED dbs with owned DDL/schema (sqlite, node:sqlite, level — in-process still counts); owned schema/migration files | consuming someone else's hosted API without owning storage |
| `distributed` | any SIDE-EFFECTFUL remote boundary: payments, email/SMS, queue/broker publish, webhook handlers, bot messaging SDKs, multiple owned services reconciling state. FRAMEWORK-WRAPPED senders count: an auth provider configured with an SMTP transport, e.g. next-auth EmailProvider, IS email-sending usage even with no direct nodemailer import. Publisher-side evidence alone is SUFFICIENT — the consumer usually lives outside the repo | READ-ONLY consumption of remote APIs (fetch-and-render); analytics beacons; redis as a plain same-process cache (get/set/del only) |

**Linter and hook.** Run `node ../../lint/cli.mjs probe <repo>` (path from this SKILL.md). Present it at Confirm; never infer a linter from `package.json` alone.

## Phase 2 — Select (per rule, evidence-cited)

Candidates = the ENTIRE `corpus/`.

**Opt-in gate (deterministic).** A `corpus-optin/` rule enters candidacy solely when the user names it at invocation — then read it from `corpus-optin/`.

A candidate installs iff the repo contains the SUBJECT-SURFACE the rule governs — code where the rule's `Detect:` question is askable — cited as ONE FILE path. The rule's `Not-when:` can veto. An actual violation is NOT required (rules are prevention). Existing COMPLIANCE is evidence FOR install: a repo already doing the mandated shape has the surface.

A fired tag earns NOTHING by itself — each rule's OWN Detect question must be askable at the cited file. A repo that publishes to Redis does not thereby get every distributed rule: with no replicas, no supervised queue, no versioned concurrent writes, the fold/restart-policy/write-conflict rules are skipped, each with its reason.

- Subject-bearing rule: `command-vs-fact-when-reconciled-elsewhere` installs iff the repo has async-reconciled state (a server ack, a queue, a webhook-confirmed flow) — cite the file. A repo that names no events does not get the event-naming rules.
- Universal-subject rule (subject is "any code": naming, transformation shape, comments, function design): passes trivially — cite any substantive source file. Never manufacture deeper evidence.
- A rule whose mandated shape requires TypeScript (casts, branded types, `satisfies`, compile-time exhaustiveness) never installs in a pure-JS repo.
- Candidacy does NOT mean universal-subject: command/event-naming, intent-vs-fact splits, and ledger rules are candidates like everything else but subject-bearing — they need their surface (a named event vocabulary, state reconciled elsewhere, an append-only store).
- Test-scoped rule: its subject is the CODE UNDER TEST, never test-file presence — a zero-test repo with testable logic still earns the general testing rules (cite the testable code). Test rules with a more specific shape (roundtrip laws need encode/decode pairs; property generators need domain invariants) still need THAT shape cited.
- Every rejected candidate gets a one-line reason, surfaced at Confirm.

Method — DEEP by design; spend the tokens. Use **judge** skill on each candidate rule, against its own full text and the real repo, returning `install + citation` or `skip + reason`. On a large repo, use **router** skill to batch rules that look at the same code across agents; a narrow surface stays inline.

## Phase 3 — Confirm

Present compactly: the extracted facts (each with file evidence), the proposed tag set, and the proposed rule set — each rule as name + citation + its one-line statement (the user must see what each rule requires) — plus the rejected candidates grouped with their reasons, plus any gate hook wiring, linter check dry-run rows, and external measure tools (see `wiring.md`).

The statement is the rule's opening mandate: the file's first sentence, extended to the next only when the first merely scopes or defines without stating the mandate (e.g. `derive-dont-sync`, `module-is-the-noun-functions-are-bare-verbs`). Never `_Avoid_`, `Detect:`, or `Not-when:`. A corrected set replaces yours without argument; redo the affected phases. When the invocation already asks to install, that request confirms the rules: write them (Phase 4) and present this for correction. Otherwise write only after explicit confirmation. A gate's hook wiring and any external measure-tool install require explicit confirmation first either way.

**Propose-only mode:** if the invocation asks for a proposal only (evals, dry runs), read `propose-only.md` and follow it instead of confirming or writing.

## Phase 4 — Write

Copy each confirmed rule's file verbatim to `.claude/sound/<topic>/<rule-name>.md`, a plain reference file. `<topic>` is the rule's parent directory in the corpus. These live OUTSIDE `.claude/rules/`, so they never auto-load; the browsable `.claude/sound/` tree IS the map `sound:prime` points at. No marker, manifest, or hash anywhere.

If any confirmed rule carries a `.gate`, `.check.mjs`, or external measure tool, read `wiring.md` and follow it.

## Re-runs

If `.claude/sound/` already exists, read `re-runs.md` before writing anything.

## Failure modes to keep loud

- Corpus unreachable / rule file unparseable → stop before writing anything.
- User declines all tags → Phase 2 still runs over the full corpus; rules whose surface lives behind a declined tag are skipped with that reason. Say that's what happened.
- Repo has no JS/TS at all → the corpus doesn't apply; say so and install nothing.
