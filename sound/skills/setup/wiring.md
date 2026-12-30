# Wiring gates, checks, and measure tools

## Pre-commit gates (`.gate`)

A rule with a `<rule-name>.gate` beside it in the corpus installs that file too, verbatim and executable, and is wired as a pre-commit hook through the hook manager the repo already uses — only after explicit user confirmation. `<gate>` below is `.claude/sound/<topic>/<rule-name>.gate`, from the repo root. The probe's `hook.manager` names the row.

| `hook.manager` | Wire |
|---|---|
| `lefthook` | `pre-commit: commands: <rule-name>: run: <gate>` |
| `pre-commit` | a `repo: local` hook: `id: <rule-name>`, `entry: <gate>`, `language: script`, `pass_filenames: false` |
| `husky` | a `<gate>` line in `.husky/pre-commit` |
| `husky-v4` | `<gate>` chained with `&&` onto `husky.hooks.pre-commit` in `package.json`; absent → set it to `<gate>` |
| `hooks-path` | a `<gate>` line in that folder's `pre-commit`; folder missing → say so, wire nothing |
| `git` | a `<gate>` line in `.git/hooks/pre-commit`, created executable if absent |

An entry already naming `<gate>` stays as it is. A declined wiring leaves the gate installed but unrun — say so.

## Linter checks (`.check.mjs`)

When confirming before writing (Phase 3), get one row per rule with a check by running `node ../../lint/cli.mjs install <repo> --rule <name>=<cite> …` without `--write`: it measures and restores every file.

| Row status | Show | Result |
|---|---|---|
| `would-install` | linter and config, severity, repo hits, repo rules that flag the check's valid code | installs |
| `covered` | the repo rule and config file that already flag every invalid case | installs nothing |
| `no-linter`, `manual`, `cannot-run`, `reverted` | the note | stays prose; the rule's prose still installs |

In Phase 4, a rule with a `<rule-name>.check.mjs` beside it runs as a lint rule inside the repo's own linter. Install with `node ../../lint/cli.mjs install <repo> --write --rule <name>=<cite> …` (`<cite>` is the Phase 2 file). The script copies each check to `.claude/sound/<topic>/`, generates `.claude/sound/plugin.mjs` (the linter's entry point, not a record), wires it into the config the cited file falls under, then verifies: the check's own cases through the repo's config, and the whole lint before and after. A failed verification restores every touched file byte-for-byte and says why. It adds no dependency, linter, or hook manager. A `manual` row carries the exact lines to add by hand: print them and leave the config alone.

## External measure tools

A rule whose `Detect:` reads a measure from an external tool needs that tool on `PATH`. If it is missing, ask for explicit per-install confirmation before installing it. If the user declines or the install fails, leave the rule's prose installed and say why.

| Measure | Tool | Pinned install (after explicit confirmation) |
|---|---|---|
| cognitive complexity | `moznion/cccc` (`v1.12.0`) | `cargo install cccc-cli --version 1.12.0 --locked`; no `cargo` → download the `v1.12.0` release archive for this platform, verify BOTH `gh attestation verify <archive> --repo moznion/cccc` AND its SHA-256 below, then place its `cccc` binary into a folder on `PATH` |

Verified `moznion/cccc` `v1.12.0` release archive SHA-256 checksums:

| Archive | SHA-256 |
|---|---|
| `cccc-v1.12.0-aarch64-apple-darwin.tar.gz` | `b17ab4b7006c9555ab59e9cc4373ad4ccb92253401e62679bc651d32ef17bad5` |
| `cccc-v1.12.0-x86_64-apple-darwin.tar.gz` | `c978c22859ffde13bfaeb023bc38b2f20e50247daa5300d7d295a27f7228ccdd` |
| `cccc-v1.12.0-x86_64-unknown-linux-musl.tar.gz` | `550602b08f0fa5988b7ec90174e148afb6e38d758aa5de9b60b2938d187e8f40` |
| `cccc-v1.12.0-aarch64-unknown-linux-musl.tar.gz` | `4fdf701b656d213f0c5d18e5d7dd5ed6dc7e31c7f37a349ebc835ff906586973` |
| `cccc-v1.12.0-x86_64-pc-windows-msvc.zip` | `491d652a3080cf8b3c106cb8276e26e92653da79a4e33a3aecea82d7d5028540` |
