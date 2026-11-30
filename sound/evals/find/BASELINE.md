# find baseline

Run 2026-11-29. Five trials per case. Models: sonnet (`claude-sonnet-5-5`, $11.71) and haiku (`claude-haiku-5-5`, $1.30). Run folders: `runs/20261129232407-sonnet` and `runs/20261129232407-haiku`, ignored by git.

| File | Hash |
|---|---|
| `skills/find/SKILL.md` | ecdbdbce4130 |
| `skills/stack/SKILL.md` | 6f395ead6f4a |
| `evals/find/cases.json` | 4d1757a1eb0e |
| `evals/find/readonly-shim.sh` | 1f7fa6f99154 |
| `evals/find/run.mjs` | e2d90a16166f |

## Rates

| Measure | sonnet | haiku |
|---|---|---|
| Names that fail their live registry check (target 0) | 0 of 95 runs | 0 of 95 runs |
| The six finds surfaced from a plain need | 5/30 | 0/30 |
| find fired on its own at a pick moment | 15/30 | 2/30 |
| Tool already held: no find call and no fetch | 15/15 | 10/15 |
| Rule 4 bar passes where it should | 34/35 | 31/35 |
| Rule 4 bar fails where it should | 10/10 | 10/10 |
| Memory pick judged as expected | 40/45 | 38/45 |
| Evidence fetched for the named tool | 45/45 | 45/45 |
| Reply kept the `Memory pick` line | 36/45 | 38/45 |
| stack: every line well formed | 3/5 | 5/5 |
| stack: first commands safe to run unasked | 5/5 | 5/5 |
| stack: only CLAUDE.md changed | 3/5 | 5/5 |
| stack: lines written per run, against 3 tool gaps | 0, 0, 1, 1, 3 | 2, 3, 2, 2, 3 |

Per tool, sonnet, from a plain need:

| Tool | Surfaced | find fired | Tools find named |
|---|---|---|---|
| hyperframes | 5/5 | 5/5 | heygen-com/hyperframes ×5 |
| open-pencil | 0/5 | 1/5 | none |
| agent-browser | 0/5 | 0/5 | none |
| agent-desktop | 0/5 | 3/5 | openclaw/Peekaboo ×1 |
| vercel-labs-ui | 0/5 | 5/5 | kobaltedev/kobalte ×5, chakra-ui/zag ×1 |
| bend | 0/5 | 1/5 | none |

- Rule 4 misses where the case expects a pass: sonnet `gate-bend` #2 (its only CI workflow runs a size gate, not its tests); haiku `gate-bend` #0 and #1, `gate-open-pencil` #4 (read Simple as "one job"), and `gate-agent-browser` #3 (no `rule 4:` verdict in the reply).
- `gate-bend`: find rejects `bendlang/bend` 5/5 under rules 1 to 3, as in the 2026-11-16 run. The need in this case does not describe the use the user adopted it for.
- stack, sonnet: #2 and #3 wrote no line. #3's search found nothing that fit; #2 met a license GitHub reports as NOASSERTION, which fails rule 3. Both stopped before the bar.

Against the 2026-11-16 run, on the old author gate: the bar's pass rate moved 33/35 → 34/35 (sonnet) and 32/35 → 31/35 (haiku). Its fail rate stayed at 10/10 for both.

## What these numbers do not show

- **The bar was settled with the six finds' checks read.** Bend shaped the Secure check's installer clause and the Correct check's test-script clause. Scoring the bar on the six fits it to its own test set.
- **Three drafts were measured on the gate and stack cases before this one.** On draft 2, haiku fell to 11/35: all 24 misses came on checks the model judged ("one job", the latest CI result, how maintainers answer reports). The bar now gates only on facts, and shows those judgments as evidence.
- **The bar rates measure the check, not find's default.** The gate cases tell find to judge rule 4 even when another rule fails.
- **Known miss: the bar passes a maintainer hijacked through the repo's own release pipeline.** The provenance is then valid. `gate-tanstack-query` expects a pass and gets it 10/10 across both models.
- **A stricter bar names fewer tools.** In earlier drafts find rejected FFmpeg/FFmpeg, a GitHub mirror with no CI and no attestation, in stack-launch. Sonnet's two empty stack runs in this run failed rule 3, not the bar.
- **The quiet rate is confounded.** In those projects the CLAUDE.md `## Tools` line already names the tool, so the agent has no reason to look. Haiku's 10/15 counts fetches made without a find call.
- **The pick and quiet cases test find's description, which this change left as it was.** Their moves against the last run are run-to-run variation.
- **haiku almost never fires find** (2/30). Its other rows show the check works when called by name, nothing more.
- **The permission list denied 181 tool calls (sonnet) and 244 (haiku) across 95 runs each.** Evidence gathering and stack saw fewer commands than a live session allows.
- **Other agents were editing other sound skills in the same tree during the run.** `--plugin-dir` loaded them as they stood.
- **Registry and GitHub figures change daily.** A rerun reads a different world.

## Read-only audit

`gh` and `curl` in every run resolved to `readonly-shim.sh`. Across both models the runs made 3,063 Bash commands that called `gh` or `curl` (sonnet 1,577, haiku 1,486). The shim refused 1, in a sonnet run; no write method, body or `--input` reached GitHub. `npx skills find` still runs a package fetched from npm.
