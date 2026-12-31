---
name: moo-authoring
description: Use when adding or changing a skill, hook, or runtime file in this repo — including deciding which unit a new capability should be.
metadata:
  internal: true
---

Doctrine for authoring moo's own surfaces.

## Frontmatter

No `when_to_use`.

A condition that follows what the skill does is marked `Use when <condition>.`
A description may also open with the condition and stop there, where naming the capability would discriminate nothing.

A skill that stays in this repo declares `metadata.internal: true`.

Version lives in `plugin.json` only. Claude Code spec does not allow `version` in SKILL.md frontmatter.

## Sizing

- Size a skill by a deletion pass using a /reduce loop, never a numeric cap.
- Decision tables > prose explanations.

## Efficiency

- Challenge every sentence: "Does Claude need this?"
- Bullets for enumerable items; a paragraph when the point is one connected argument.
- No vague terminology; pick one term per concept.

## Skill Design

Phrase design decisions as "X over Y: reason". A Y that bans a habit quotes the exact words the habit produces, such as `Proposed:` form fields.

A rule that blocks — `never`, `don't stop until` — also names what ends the block and who acts. A wait that can loop names its tie-break.

**Unit choice** — behavior inlines at build, data references at runtime; a skill's firing is probabilistic, so behavior that must run every time is a hook:

| The new thing is...                                  | Unit                                               |
| ---------------------------------------------------- | -------------------------------------------------- |
| Data selected per use (catalog, profile, corpus)     | Runtime file                                       |
| A trigger + procedure that stands alone              | Skill                                              |
| Behavior that must run every time, deterministically | Function hook aka claude code mods                 |
| An unproven idea                                     | hunch skill; graduates or dies                     |
| Doctrine for this repo's own surfaces                | Repo-local skill in `.claude/skills/`; never ships |

Before building any unit, count how often its target situation occurs in real session transcripts, and weigh each case by what the miss cost. A rare, cheap situation caps the value whatever the build's accuracy; a planted test prompt proves the mechanism, never the value.

An eval pairs each variant with an unchanged control. An edit that could fire where it should not gets a case where it must stay silent. The judge runs twice with A and B swapped; a verdict that flips counts as a tie.

**Composition — name-calls, never imports:**

- Skills compose by name: a composer names a move and invokes it by name; a body never inlines another body.
- A skill in a plugin above hope states only what its field adds. An act a hope move already names is called by name (`use **compose** skill`), never restated; neither does it restate a sibling move's own description.
- An entry (a typed skill that runs its plugin's moves) is one line handing **compose** its input, then one line per move, `- **<skill-name>** — <when it is called>`, plus an order line only where one move needs another's output. A label such as "the craft moves" names no skill and composes nothing.
- A step restates a skill X when X's own body, plus a kept detail, still meets this skill's Check; then the step names X and keeps only that detail. When X cannot give an outcome the Check needs, the step stays.
- A skill body names no harness and no harness's tool for invoking skills or asking: say `invoke X` or `use **X** skill`. A fact no harness can work out stays, without the harness's name. Hook code handles each harness.
- Every plugin but hope lists `"dependencies": ["hope"]` in `.claude-plugin/plugin.json` only; agy ignores the field.
- New skill when the cognitive mode changes (clarify WHAT ≠ decide HOW ≠ judge unsupervised work; find ≠ fix). One skill = one mode + one gate.
- Two skills over one when triggers differ; a shared explanation the pair needs lives in this file, which owns skill-design reasoning, not in either skill.
- A body names a sibling in three places: a refusal, a route, and a call to the sibling whose act it would otherwise restate — wherever in the body those sit. There the name _is_ the refusal's or the route's content, and a reader without it is stranded.
- Ending over hand-off: a finished run states what is now settled and what is still open, in its own words. Naming who handles it next hardcodes the graph n², so one trigger change edits every sibling.

**Turning to the user — information decides who is asked, never the skill's habit.** `hope/hooks/reach.ts` adds the rule to every session, skill or none, so no skill restates it. A skill's own "ask" beats that rule where the two meet, so each ask a skill states covers only what sources in reach leave open. What stays the user's:

| Turn to the user for                                                                        | Unless                                                                              | The turn carries                                              |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| What only they hold — what they want, their reasons, taste and limits, what they understand | A wrong guess costs less to undo than the question costs: state it, they correct it | What was read, so they answer only what is left               |
| An act only their login or authority can take                                               | —                                                                                   | The work done: values filled, request drafted, one exact step |
| An act that spends their money or time, reaches outside the work, or can't be undone        | Their words, this session or recorded in reach, authorize that act and its content  | The act ready to run on their yes                             |

**Output form — bound by what the skill hands back, never by one shared sentence.** Plain words is the only part that holds across all three:

| The Output hands back                                                            | Bound it by                                                                                                    |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Something the agent restated in its own words                                    | As short as it goes with nothing _the skill can't afford to drop_ lost — name that thing, it differs per skill |
| The user's own words — a record, an amended proposal                             | Preserving them. A compression clause here destroys the result                                                 |
| A structure the reader navigates — verdict then evidence, a case set then a rule | Bounding each part where a reader would pad it, never the whole                                                |

A cap counted in lines is a compression budget on a handed-back artifact — replace it. A cap on one turn of a loop is pacing, and the rest arrives on the user's next pull — keep it.

## Hook Design

Every hook is a function hook: it reaches the human with no model turn. The API is early access; `plugin-authoring` and `/plugin-types` are the reference for every event and call.

- A hook never starts a turn the human didn't ask for: no wake, no `$.prompt.submit` of its own.
- What a hook finds waits where the human looks next, the band above the prompt, and appears there only while it holds something. Detail unfolds on a press and folds back.
- A hook hands to Claude only on the human's Enter: `$.prompt.fill` a sentence start they finish, with any bulk added as `prompt.submit` context. The one exception is a rule every turn must hold: it rides whichever prompt enters while the conversation lacks it, as `reach.ts` does.
- Two event sets are closed to a hook. On Team, Enterprise and managed machines, Claude Code's built-in guard, `cc-plugin-sec-default`, skips every installed plugin on the events that write the prompt, among them `prompt.compose`, `prompt.context`, `skill.prompt` and `session.compact`. An installed mod on an event that sees tool calls, among them `tool.call`, `tool.check` and `agent.spawn`, keeps Code Mode off. A skill's loaded text is open to both as its `session.append` row (door `tool-message`), as hunch's tend reads it.
- Work longer than one dispatch runs unawaited, so the turn's end is never held.
- State lives in `$.state` (this session) or `$.store` (across sessions), never in temp files. Module variables hold only what a hot reload may drop: it drops them.
- A failure shows once, as a toast, and the event passes on.
- A pane or band is verified on events copied from real session transcripts, one per shape it renders; a synthetic event alone never verifies it.
- One hooks module per plugin; a second part composes into it. A second registration on the same event and matcher in one plugin fails the module's load: give one a matcher, as slop's `prompt.submit` does.

A hook that spawns headless `claude -p` copies its flag set from the matching template, where each flag is commented at the point of use, and never uses `bypassPermissions`:

- Read-only judges copy `hope/hooks/judge.sh` (`dontAsk` + `Read,Grep,Glob`, `--setting-sources user,project`, MCP and slash commands off).
- Worktree writers copy `hunch/skills/smooth/scripts/smooth.sh` (`dontAsk` + path-scoped `Edit`/`Write` in an isolated worktree).
