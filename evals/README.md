# Evals of rules, moves and profiles

Measured on 30 December 2026 with 249 model calls. Each run uses the local `claude`, `codex` and
`agy` sign-ins, refuses under CI, counts every call and stops at 250 (`EVAL_CALL_CAP`). Answers are
kept in `evals/workspace/`, which git ignores, so a rerun on the same machine spends nothing.

| Question | Run | Result |
|---|---|---|
| Does Plain still invent causes? | `bun hold/evals/plain/run.ts --run` | old line 1 of 9, new line 0 of 9 |
| Which rules do models follow unprompted? | `bun hunch/evals/prior-scan.ts --run` | 3 rules to test by removal |
| Do four moves beat no skill? | `bun evals/pilot/run.ts --run` | 2 clear, 1 split, 1 loses |
| Do richer consult profiles predict better? | `bun hope/evals/consult-fidelity.ts --run` | no |

## Plain's errors line

One invented cause in nine replies against none in nine is too few to show that the new line helps.
codex judged these replies; Sonnet wrote them.

## Four moves

Share of blind comparisons won by replies written with the skill. 50% is a tie.

| Move | claude | codex | agy | Unseen cases |
|---|---|---|---|---|
| hope:premortem | 90% | 64% | 94% | 82% |
| design:decide-states | 69% | 69% | 100% | 85% |
| hope:intent | 89% | 15% | 72% | 73% |
| hold:commit-then-reveal | 47% | 0% | 0% | 7% |

- `hope:intent` passes on two judges of three. codex marks it down for asking before it acts.
- `hold:commit-then-reveal` works over two turns, and the run shows one: judges never see the reveal.
- agy scored 12 of 16 cases; four calls gave no answer. It scored one case of `commit-then-reveal`.
- Sonnet wrote every reply, so the claude column is Sonnet judging its own work. Give it less weight.
- Neither arm had tools or the sibling skills.

## Rules models follow unprompted

Ten drafts without the rules, one drafting model. A high count is a reason to test removal, never to
delete.

| Rule | Drafts that kept it anyway |
|---|---|
| Plain: hand the exact text when the reader will run or paste it | 10 |
| reach: name the check that will show it matches the ask | 9 |
| Plain: say only what the reader would miss if it were gone | 8 |

## Consult profiles

Average score from 0 to 3 on ten sealed decisions, two trials, one judge: no profile 2.95, old profile
2.85, rewritten profile 2.7. The model already knows these decisions, so the test leaves no room to
show a gain. It needs less famous ones.
The rewritten profiles are not in use; commit 10554b8b holds them.
