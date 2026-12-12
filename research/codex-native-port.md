# Codex native port of moo.md

**Verdict:** Codex runs all seven plugins' skills as-is, and its hook JSON matches Claude Code's closely enough for an adapter over the existing `hooks/core/` logic. Bands, panes, buttons, the output style and the `fresh-reader` agent have no plugin-level home and stay gaps.

Facts come from Codex CLI 0.177.3 (source tag `rust-v0.177.3`, commit 58a34cde) and the official docs. Items marked **probe** I confirmed by a headless run of `gpt-5.6-luna` at low effort against a scratch `CODEX_HOME`; each states the command shape so the builder can repeat it. A probe is a check, not a citation.

## Sources

| Tag | Where |
| --- | --- |
| [hooks] | https://developers.openai.com/codex/hooks.md |
| [plugins] | https://developers.openai.com/codex/plugins/build.md |
| [skills] | https://developers.openai.com/codex/skills.md |
| [subagents] | https://developers.openai.com/codex/subagents.md |
| [agents-md] | https://developers.openai.com/codex/guides/agents-md.md |
| [exec] | https://developers.openai.com/codex/noninteractive.md |
| [prompts] | https://developers.openai.com/codex/custom-prompts.md |
| [src] | https://github.com/openai/codex/tree/rust-v0.177.3/codex-rs (paths below are inside it) |

## Feature table

Fit: **native** = works with no code change; **adapter** = new code over `hooks/core/`; **gap** = no Codex equivalent.

| Claude Code feature (plugin) | Codex mechanism | Fit |
| --- | --- | --- |
| Skills, all seven plugins | `skills/` dir in each plugin; listed as `hope:intent`, `hold:learn` (**probe**: `codex debug prompt-input hi`). Frontmatter `name`, `description` [skills] | native |
| Marketplace install | `.claude-plugin/marketplace.json` is read as a fallback but its name `moo.md` is rejected (`.` is illegal); add `.agents/plugins/marketplace.json` named `moo-md` [src: `core-plugins/src/marketplace.rs` l.22–27; plugins] | adapter |
| Plugin manifest | `.codex-plugin/plugin.json` wins over `.claude-plugin/plugin.json` [src: `utils/plugins/src/plugin_namespace.rs` l.38–75; `exec-server-protocol/src/protocol.rs` l.56–60] | adapter |
| `/hope:full`, other slash entries | skills; call as `$hope:full` or pick in `/skills` [skills]. Custom prompts are deprecated [prompts] | native (new spelling) |
| hope `reach` (rule injected on prompt) | `SessionStart` or `UserPromptSubmit` hook returns `additionalContext` (**probe**: model obeyed an injected marker) [hooks] | adapter |
| hope `slop` judge (edits → verdict) | `UserPromptSubmit` records git's changed files; `Stop` starts `judge.sh` with `codex exec` apart from the hook; findings ride the next prompt as `additionalContext` (**probe**: README.md:2 finding reached the model next turn). Untracked files are skipped, as on agy | adapter |
| hope `memory` (agy only) | `SessionStart` hook, `source` = `startup\|resume\|clear\|compact` re-fires after compaction [hooks]; a `resume` keeps the texts it was shown. Writes go through `apply_patch` outside the workspace, so the sandbox asks | adapter |
| hunch `named` (run named skills) | A `$hope:reduce` mention anywhere in the prompt injects that skill's body (**probe**: model quoted its first line without opening a file) | native |
| hunch `unsaid` (label check, ask) | `Stop` starts a `codex exec` label call apart from the hook; its questions ride the next prompt (**probe**: two "You never said" questions reached the model) | adapter |
| hunch `tend` text parts (open questions, owed steps) | `UserPromptSubmit` / `Stop` hooks reuse `core/tend.ts` | adapter |
| hunch `tend` UI: band, pane, buttons, short-reply redraw | none; hooks emit text only (`systemMessage` shows one warning line) [hooks] | gap |
| hope slop UI: button, pane, `/fix-slops`, `/forget-slop-rejects` | none; commands become skills, UI is dropped | gap |
| hold `Plain` output style | plugins ship skills, MCP, apps, hooks only [plugins]. hold's `SessionStart` hook prints the style's body as plain stdout, which Codex adds as context (**probe**) | adapter (weaker) |
| hope `fresh-reader` agent | agents are TOML in `~/.codex/agents/` or `.codex/agents/`; not plugin-shipped [subagents]. `hope/codex/agents/fresh-reader.toml` is generated from the Claude agent by `site/tools/sync-codex-agents.sh` | gap (installer copies) |
| `dependencies: ["hope"]` | field absent from the manifest parser [src: `core-plugins/src/manifest.rs` l.50–72] | gap (install all) |
| Hook trust on install | non-managed and plugin hooks stay skipped until reviewed in `/hooks` [hooks; plugins] | gap |
| `hold/rules/AGENTS.md` with `@[Plain](…)` | no include syntax documented [agents-md] | gap |
| Skill descriptions, which pick a skill | Codex 0.177.3 omits them by default (feature `omit_skill_descriptions`, stable, on); `codex features disable omit_skill_descriptions` restores them (**probe**) | adapter (installer) |
| `~/.agents/skills` file copies | Codex reads them too, so `intent` lists beside `hope:intent`; a `[[skills.config]]` entry with the copy's `path` and `enabled = false` hides it (**probe**) | adapter (installer) |

## Hook payloads (measured, 0.177.3)

All hooks get JSON on stdin. Plugin hooks also get env `PLUGIN_ROOT`, `PLUGIN_DATA`, `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA` [plugins l.917; **probe**].

Common input fields: `session_id`, `transcript_path` (null under `--ephemeral`), `cwd`, `hook_event_name`, `model`, `permission_mode`. Schemas: `hooks/schema/generated/*.schema.json` [src].

| Event | Extra input | Output the adapter writes |
| --- | --- | --- |
| `SessionStart` | `source`: startup, resume, clear, compact, fork | plain stdout or `{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"…"}}` |
| `UserPromptSubmit` | `turn_id`, `prompt` | same shape with `hookEventName:"UserPromptSubmit"`; block with `{"decision":"block","reason":"…"}` |
| `PreToolUse` | `turn_id`, `tool_name`, `tool_input`, `tool_use_id` | `permissionDecision`, `updatedInput`, or `additionalContext` |
| `PostToolUse` | as above plus `tool_response` (a string) | `additionalContext` or `decision:block` |
| `Stop` | `turn_id`, `stop_hook_active`, `last_assistant_message` | stdout must be JSON; `{}` passes, `{"decision":"block","reason":"…"}` continues the turn |

Edit detection, **probe**: `apply_patch` arrives as `tool_name:"apply_patch"` with `tool_input.command` holding the patch text (`*** Add File: <abs path>`, `*** Update File:`, `*** Delete File:`). Shell edits arrive as `tool_name:"Bash"`. Hosted tools such as web search send no hooks [hooks].

Not in the payload: a per-turn "edit turn" flag, a skill list, the conversation text. Keep per-session state in `PLUGIN_DATA` keyed by `session_id`, and reset it on `SessionStart` with `source:"compact"`. Do not parse `transcript_path`: its rollout format is internal and unstable [hooks].

Common output fields: `continue`, `stopReason`, `systemMessage`. `suppressOutput` is parsed but unused [hooks]. A hook that fails must exit 0 with `{}`, as the repo's fail-open rule demands.

## Plugin format and install

Layout the builder adds to each plugin, beside the existing folders:

```text
<plugin>/
├── .codex-plugin/plugin.json   # name, version, description only
├── hooks/codex.json            # named by the manifest; hope, hunch, hold
└── hooks/codex/                # adapter: run.sh, run.ts, io.ts
```

- **Manifest.** `.codex-plugin/plugin.json` carries `name`, `version`, `description`, the same trio as `.antigravity-plugin/plugin.json`, plus `"hooks": "./hooks/codex.json"` where the plugin has hooks (**probe**: the key loads that file; `hooks/hooks.json` stays free for other hosts). Skills in `skills/` are found by directory [plugins].
- **Why not reuse `.claude-plugin`.** Codex reads its `hooks: ./hooks/claude.json` and fails with `unknown field \`modules\`` on every session (**probe**, hope and hunch). A `.codex-plugin` manifest without `hooks` ends the problem: Codex then loads `hooks/hooks.json` by default [plugins l.875; **probe**].
- **Hook file shape.** `{"hooks":{"<Event>":[{"matcher":"…","hooks":[{"type":"command","command":"sh ${PLUGIN_ROOT}/hooks/codex/run.sh","timeout":60}]}]}}`. Handler types `prompt` and `agent` are parsed and skipped; use `command` [hooks].
- **Marketplace file.** `.agents/plugins/marketplace.json`: `name:"moo-md"`, one entry per plugin with `source:{"source":"local","path":"./hope"}`, `policy:{"installation":"AVAILABLE","authentication":"ON_INSTALL"}`, `category` [plugins]. **Probe**: all seven list and install from it.
- **Install commands.**

```sh
codex plugin marketplace add saadshahd/moo.md
codex plugin add hope@moo-md
codex plugin list
```

`codex plugin add` writes `[plugins."hope@moo-md"] enabled = true` into `config.toml` and copies the plugin to `$CODEX_HOME/plugins/cache/moo-md/hope/<version>` (**probe**). `--json` prints `pluginId`, `installedPath`, `authPolicy` [https://developers.openai.com/codex/cli/slash-commands.md]. **Probe**: the GitHub shorthand works, with `--ref <branch>` for a branch.

## Build plan

1. **Manifests.** Add `.codex-plugin/plugin.json` to all seven plugins; extend `site/tools/check-manifests.sh` to fail on drift from `.claude-plugin/plugin.json`, as it does for agy.
2. **Marketplace.** Add `.agents/plugins/marketplace.json` (`moo-md`, seven entries). Repeat the add/list/add probe.
3. **Skills only first.** Ship steps 1–2 alone. All seven plugins then work for skills, namespaced as in Claude Code. This is the first release.
4. **Installer.** In `site/public/install.sh` and the README, replace the skills.sh copy for `.codex` with the two commands above. Remove the old copies: the unnamespaced duplicates (e.g. `grasp` beside `hold:grasp`) show in the same skill list (**probe**).
5. **Adapter.** Add `hope/hooks/codex/` and `hunch/hooks/codex/` beside `agy/`, reusing `hooks/core/`. Map agy `PreInvocation` → Codex `UserPromptSubmit` (and `SessionStart` for `memory`), agy `Stop` → `Stop`. Keep `run.sh`'s node check and fail-open message. Replace transcript reads with `PLUGIN_DATA` state.
6. **Judge.** In `hope/hooks/judge.sh` add a `codex` branch beside `claude -p` and `agy -p`: `codex exec --ephemeral --ignore-user-config --ignore-rules -s read-only -m <small model> -` [exec]. **Probe**: `--ignore-user-config` loads no user plugins, so judge runs fire no hooks; keep `HOPE_JUDGING=1` anyway.
7. **Text adjustments.** tend's owed-step line says "by opening its SKILL.md" on Codex; there is no Skill tool. Slop findings ride the next prompt, so a turn's end is never held.
8. **Style and agent.** Inject Plain through `SessionStart` `additionalContext` in `hold` (new `hooks/hooks.json` there). Have the installer copy `fresh-reader` to `~/.codex/agents/fresh-reader.toml` (`name`, `description`, `developer_instructions` required [subagents]); generate it from the agy copy as `sync-agy-agents.sh` does.
9. **Verify.** Run `codex exec --dangerously-bypass-hook-trust --json` against a scratch `CODEX_HOME`; check each hook's stdin log against the payload table, then once through `/hooks` in the TUI to confirm the trust flow.

## Gaps, named plainly

| Gap | What happens | Decision for the owner |
| --- | --- | --- |
| Hook trust | Every hook is skipped until the user reviews it in `/hooks`, and again after any script change [hooks]. Trust is stored as a content hash under `[hooks.state]` in `config.toml`; the hash recipe is undocumented, so the installer must not forge it | Document "open `/hooks`, trust, once"; accept re-review per release |
| Lifecycle-hook docs caveat | [plugins] says hooks are supported for plugins installed manually in the desktop app and make a plugin ineligible for the public directory. The CLI loaded them in my probes | Do not target the public directory |
| No band, pane, button, redraw | hunch `tend` and hope `slop` lose their UI; only text hooks remain | Accept text-only, or leave the UI Claude-only |
| No plugin output style | Plain arrives as injected context, not as a system-style override, and may weigh less | Measure Plain adherence on Codex before claiming parity |
| No plugin agents | `fresh-reader` needs a file copied outside the plugin | Installer step, or drop it on Codex |
| No `dependencies` | `hope:intent` calls fail if hope is absent | Installer adds all seven |
| No Skill tool, no `/plugin:command` | Skills are read from disk and called `$name`; text that says "Skill tool" is wrong | Hook text names Codex's way; skill bodies name no harness, so they stay as they are |
| No `@[...]` include | `hold/rules/AGENTS.md` is not read as a rule; Codex reads `AGENTS.md` from `~/.codex` and the repo only [agents-md] | Drop the file for Codex |
| `command.run`, `session.append` | `/fix-slops`, `/long`, `/cards` and the door tool-message have no hook | Skills replace commands; drop `session.append` |
| `turn.complete` | Nearest event is `Stop`; it also fires for chat-only turns | Gate on files git lists as changed since the prompt |
| No bare skill name | `$hope:intent` injects the skill's body; `$intent` does not, alone or mid-sentence (**probe**, 0.177.3). The `~/.agents/skills` copies would answer to bare names, but list every skill twice, so the installer hides them | Keep Codex's prefix (user's pick) |
| No subagent mark | A hook payload does not say whether a subagent sent it, so `memory` cannot skip subagents as agy does | Accept |
| Work order in a non-final message | `unsaid` reads `last_assistant_message`; a model that writes the order in an earlier message of the turn goes unchecked (**probe**, once) | Accept |
| Model-judgment checks | `slop`, `unsaid` and `named` lean on a model; a small Codex model has no measured pass rate | Measure on a labeled set before shipping, per CLAUDE.md |
| Undocumented `commands` manifest key | Parsed in source [src: `core-plugins/src/manifest.rs` l.78, 170–190] but absent from the docs | Do not use |

## Not checked

- The `/hooks` trust screen (needs the TUI).
- Whether a skill list this long fits the initial skills budget: Codex shortens descriptions first and may omit skills with a warning [skills]. **Probe**: all 70 skills of the seven plugins list with descriptions on; I did not read the warning channel.
