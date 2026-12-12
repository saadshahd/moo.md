# opencode native port: research

**Verdict:** moo's seven plugins load in opencode v2.5.1 as one plugin. Every skill keeps its bare name (`intent`), `fresh-reader` is a subagent, each skill is a `/<skill>` command, `hold:Plain` rides every model call, and hope's and hunch's hooks run through a thin adapter. The bands, the pane and their buttons, an output-style setting, a marketplace and a way to keep the plugin's skill over a skills.sh copy have no opencode match; they are the named gaps below.

Every claim cites a file in the opencode source at tag `v2.5.1` (commit `d98c6c18`, repo github.com/anomalyco/opencode) or a run on the installed CLI, `opencode v2.5.1`. Docs paths are under `services/site/src/docs/content/` and written `docs/<file>`. A fact marked **run** was seen in a headless run on `opencode-go/claude-haiku-5-5` in a clean `XDG_CONFIG_HOME`.

## Feature table

| moo.md feature (Claude Code) | opencode mechanism | Fit |
| --- | --- | --- |
| Skill files, all seven plugins | Plugin registers each with `ctx.skill.transform`, id `<folder>`, unique across the seven [S2, run] | native |
| Skill call by name (`intent`) | The `skill` tool takes the id [run] | native |
| `disable-model-invocation` | `autoinvoke: false` on the registered skill [S2] | native |
| Hunch `named` (user names later skills) | Prompt hook adds the ids to `event.prompt.skills`, which loads them [S2, run] | adapter |
| Slash commands (`/compose`, `/design`) | `ctx.command.transform`, one `/<skill>` per skill; none shares a name with opencode's `init`, `goal` or `automation` [S2, run] | adapter |
| Agent `fresh-reader` | `ctx.agent.transform` as subagent `fresh-reader` with a permission list [S2, S4, run] | adapter |
| Output style `hold:Plain` | None; `plain.md`'s body is a system part on every main-session call [S2, run] | gap, adapter |
| Hook `prompt.submit` (reach, tend, slop, unsaid) | `ctx.session.hook("context")` system parts on every call of the turn [S2, run] | adapter |
| Hook `turn.complete` (slop judge, unsaid, tend) | Events `session.execution.succeeded`, `.failed` and `.interrupted` on `ctx.event.subscribe`, so a stopped turn's edits still reach the judge [S2, S6, run] | adapter |
| Main-thread filter (`!e.agentId`) | `ctx.session.get` gives `parentID` only for a child session [run] | adapter |
| `$.session.messages`, `$.state`, `$.store` | `ctx.session.context`, `ctx.storage` [S2, run] | native |
| `$.model.classify` (unsaid's labels) | `ctx.experimental.generate.text` on the session's model [S2, run] | adapter |
| Judge process (`claude -p`) | `opencode run --standalone --archived --agent plan --auto --format json`; its plain output mixes tool lines into the reply, so the hook reads the last reply from the events [S7, run] | adapter |
| UI band, pane, buttons (tend, slop) | TUI plugin slots only; headless `run` and the desktop app show none [S8] | gap |
| Marketplace, plugin `dependencies` | None; one package carries all seven [S10] | gap |
| One-line install, auto-update | `opencode plugin add 'github:saadshahd/moo.md#main'`; a branch spec updates on start [S10, run] | native |

## Sources

| Id | File at `v2.5.1` |
| --- | --- |
| S1 | `docs/skills.mdx` (Discovery, IDs, Precedence, Loading) |
| S2 | `docs/build/plugins/server.mdx` (Agents, Commands, Skills, Sessions, Events, Hooks) |
| S3 | `docs/commands.mdx` |
| S4 | `docs/agents.mdx` |
| S5 | `docs/instructions.mdx` |
| S6 | `packages/schema/src/session-event.ts` (event types) |
| S7 | `opencode run --help` on the installed CLI |
| S8 | `docs/build/plugins/cli.mdx` (Slots, Session panels) |
| S9 | `packages/plugin/src/promise/plugin.ts`: `Plugin.define` returns its argument |
| S10 | `docs/plugins.mdx` (Add, Check, Update, Reload) |
| S11 | `packages/core/src/config/plugin/skill.ts`: `CompatibilityPlugin` |

## Facts behind each row

### Skills

- moo registers each skill under its folder name, as the user calls it (`intent`, never `hope:intent`); all seventy folder names differ. An id may hold `:` too: the model loaded `hope:probe` through the `skill` tool [run].
- `ctx.skill.list()` returns `{location, data}`, not an array [run].
- opencode also reads `.claude/skills` and `.agents/skills` through `CompatibilityPlugin` [S1, S11]. It adds those skills after every plugin's transform, so a plugin cannot remove them: a late transform still saw 72 skills while the session listed 214 [run].
- A folder under `skills/` without `SKILL.md` (hunch's `owed-steps` holds only `HYPOTHESIS.md`) holds no skill; the loader skips it.

### Hooks: what each side reads and writes

| Claude Code (Claude Mods) | opencode |
| --- | --- |
| `prompt.submit`: read `e.prompt`, append `e.context` | `session.hook("prompt")`: `event.prompt.text`, `.files`, `.skills`; no context field, no reject [S2] |
| context re-sent when `holds()` fails | `session.hook("context")`: `event.system.push({type:"text", text})` on each call, never in history, so compaction cannot drop it [S2, run] |
| `turn.complete` with `!e.agentId` | `session.execution.succeeded`, `.failed` or `.interrupted`, payload `{sessionID}` [S6]. It can fire more than once per prompt: background subagent results start new executions [run] |
| `$.session.messages` | `ctx.session.context`: `{type:"user", text}`, `{type:"assistant", content:[{type:"text"|"reasoning"|"tool"}]}`, plus `idle` and `synthetic` rows [run] |
| Edit/Write touched | Tool ids seen: `edit`, `write`, `shell`, `read`, `glob`, `grep`, `skill`, `subagent`, `question`, `webfetch`, `websearch` [run]. slop snapshots git status instead, as on agy, so shell edits count too |
| `$.state` / `$.store` | `ctx.storage`, JSON, scoped to the plugin; keys `<part>/<sessionID>/<key>` |

A subagent runs in a child session, and both hooks fire for it [run]. `ctx.session.get` returns `parentID` for a child and none for a main session [run]; the adapter runs moo's parts only where it is absent.

`opencode run` exits when its turn ends, and work the hooks left running dies with it. The slop judge and unsaid's check report on the next turn, so a headless proof runs turns against `opencode serve` with `opencode run --server`.

### Agents

`hope/claude/agents/fresh-reader.md` has `tools: Read, Grep, Glob`. opencode agents take a permission list, last match wins [S4]; the plugin writes deny `*`, then allow `read`, `grep`, `glob` [run]. Agent files load from `~/.config/opencode/agents/` or `.opencode/agents/` only [S4], so skills.sh installs never had `fresh-reader`.

### Output style and rules (hold)

- No output-style setting exists in `packages/core/src`, `packages/schema/src` or the docs.
- `hold/rules/AGENTS.md` uses Antigravity's `@[...]()` include, which opencode does not expand [S5].
- The plugin pushes `plain.md`'s body as a system part on every main-session call [run]. It adds to the agent prompt and replaces nothing, which is what `keep-coding-instructions` asks. It never writes the user's `AGENTS.md`.

### Plugin package and install

- `package.json` at the repo root, `exports: {".": "./opencode/index.ts"}`. The package sits at the root, not under `::path:opencode`, because the plugin reads every plugin folder.
- `opencode plugin add 'github:saadshahd/moo.md#main'` writes the spec to the global config; a branch spec is checked on start and every 24 h, and a version that fails to load leaves the old one running [S10].
- `site/public/install.sh` runs that line when `opencode` is on `PATH`. `.config/opencode` left `OTHER_AGENT_HOMES`, so an opencode-only machine gets no skills.sh copies.

## Gaps, named

| Gap | What the user sees | Why not built |
| --- | --- | --- |
| Bands, pane and their buttons (tend card, slop findings, `/long`, `/cards`) | tend's card is a list at the reply's end; slop's findings and unsaid's questions reach the model as text on the next turn, as on agy | TUI slots only [S8]; headless `run` and the desktop app show none |
| No output-style setting | `hold:Plain` cannot be picked or turned off in opencode's settings | No such feature; delivered as a system part |
| skills.sh copies replace the plugin's skill | With Codex, Cursor, Copilot or Gemini CLI also present, `~/.agents/skills` holds copies, and `/reduce` loads the copy, not the plugin's `reduce`; both come from the same `SKILL.md`, so they differ only when one is stale | opencode adds `.agents` skills after every plugin transform and has no setting to rank one over another [S11, run] |
| No marketplace, no `dependencies` | One install brings all seven plugins; none installs alone | One package carries all seven [S10] |
| No prompt rejection | Nothing stops a prompt | The prompt hook has no reject [S2]; moo's ports never needed it |
| Skill bodies name Claude Code tools | Nine bodies (`hope:anchor`, `deepen`, `draft`, `elicit`, `intent`, `readback`, `shape`, `hunch:fly`, `pin`) name AskUserQuestion, the Agent tool or TodoWrite; opencode's are `question` and `subagent` | Rewording is skill work across every host, not this port's |
| Claude memory sharing | hope's agy memory bridge has no opencode part | opencode has no auto-memory to bridge |
