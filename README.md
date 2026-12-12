[![skills.sh](https://skills.sh/b/saadshahd/moo.md)](https://skills.sh/saadshahd/moo.md)

# moo.md (*mind on outcome*)

So you don't sit mooing and stamping the agent's mediocre average choice.

https://github.com/user-attachments/assets/30c1ab90-5620-4e0f-ba9e-ccdfc6dc7665

> **Why friction?** Because **YOU** are the world model. The agent is just your hands.
> One idea across every plugin: **agents at the pace you think.**

![moo.md meta layer: a raw seed grows through composed moves and your lean domain skills](assets/marketplace.png)

## One meta layer. Stop bloating your skills.

Don't copy intent and shaping blocks into every skill until maintaining them costs more than the work. Keep domain skills thin; **moo** sits above them, pulls them up on demand, and layers composable moves over them.

| Work | How moo fits |
| --- | --- |
| **Coding** | Pair `/hope:compose` with [superpowers](https://github.com/obra/superpowers), [mattpocock/skills](https://github.com/mattpocock/skills), or your own custom skills |
| **Writing** | Grow an essay from a rough seed, reframe a stuck angle, or run a fresh readback |
| **Thinking** | Interrogate a committed plan, invert a goal, or consult named experts |
| **Music** | Keep DAW, synth, and arrangement skills strictly about sound while moo steers choices |

## Seed → grow

Start with a raw `<seed>`. Divide thinking into small moves, plug only what fits, compose on demand. Every choice comes back previewed; every branch is yours.

![Entries and moves: plug only what fits](assets/moves-and-entries.png)

## The marketplace

Three domain-agnostic plugins, plus optional code taste (`sound`), craft moves for film, 3D and music (`craft`) and design moves for interfaces (`design`).

| Plugin | Does |
| --- | --- |
| **hope** | Decide & compose (`compose`, `intent`, `shape`, `consult`, `freeze`, `router`, …) |
| **hold** | Own it at your pace (`learn`, `grasp`, `toy`, `land`) + `hold:Plain` short replies |
| **hunch** | Experimental moves & guards (`pin`, `statechart`, `tend`, …). Graduates or dies. |
| **structure** | *(optional, communication)* Say it so a listener gets it (`say`) + a Pad sketch when a drawing lands it faster (`sketch`) |
| **sound** | *(optional, code)* Repo-matched code taste rules + live tool finder (`find`, `stack`) |
| **craft** | *(optional, film, 3D, music, motion)* Composable craft moves, no packed style (`make`, `split-reference`, `lock-anchor`, `preview-ladder`, `measure-delivered`, …) |
| **design** | *(optional, interfaces, motion, systems)* Composable design moves, no packed style (`design`, `fix-design`, `gate-motion`, `decide-states`, …) |

Full catalog & demos: [saadshahd.github.io/moo.md](https://saadshahd.github.io/moo.md/) · [Bring your own skills](https://saadshahd.github.io/moo.md/chains/bring-your-own-skills/)

## Install (30 seconds)

```bash
curl -fsSL https://roundup.sh/moo | sh
```

Detects your agent (Claude Code, Antigravity, Codex, Cursor, Copilot, Gemini CLI, opencode) and installs `hope`, `hold`, `hunch`, `craft`, `structure`, `design`, and `sound`. Re-run to update.

<details>
<summary><strong>What this runs (per agent)</strong></summary>

#### Claude Code

Installs `hope`, `hold`, `hunch`, `craft`, `structure`, `design`, and `sound` [plugins](https://code.claude.com/docs/en/plugins) + `hold:Plain`. Open sessions need `/reload-plugins`.

```bash
claude plugin install hope --marketplace saadshahd/moo.md --scope user
claude plugin install hold --marketplace saadshahd/moo.md --scope user
claude plugin install hunch --marketplace saadshahd/moo.md --scope user
claude plugin marketplace update moo.md
claude plugin update hope@moo.md
claude plugin update hold@moo.md
claude plugin update hunch@moo.md
```

Edits `~/.claude/settings.json` (keeping every other key) to set `"outputStyle": "hold:Plain"` and `"autoUpdate": true` for `moo.md`.

#### Antigravity

Installs the same plugins via `agy plugin install`, with `fresh-reader`, `/hope:full`, and the `hold:Plain` rule.

```bash
agy plugin install https://github.com/saadshahd/moo.md/tree/main/hope
agy plugin install https://github.com/saadshahd/moo.md/tree/main/hold
agy plugin install https://github.com/saadshahd/moo.md/tree/main/hunch
```

If `~/.agents/skills` copies also land on the same machine, adds their names to `exclude` in `~/.gemini/config/skills.json` so each skill lists once (keeping other keys). Watch for collisions if you own a skill with the same folder name.

#### Codex

Installs the same plugins natively from the repo's `moo-md` marketplace, with `fresh-reader` copied to `~/.codex/agents` and skill descriptions turned on (Codex omits them by default, and moo's skills are picked by them). Open `/hooks` in Codex once to trust the hope, hold and hunch hooks.

```bash
codex plugin marketplace add saadshahd/moo.md
codex plugin add hope@moo-md
codex plugin add hold@moo-md
codex plugin add hunch@moo-md
codex features disable omit_skill_descriptions
```

Skills are called `$hope:intent`; Codex does not resolve a bare `$intent`. If `~/.agents/skills` copies also land, adds a disabled `[[skills.config]]` entry per copy to `~/.codex/config.toml` so each skill lists once.

#### opencode

Installs the same plugins as one [opencode plugin](https://opencode.ai/docs/plugins), with `fresh-reader`, a `/<skill>` command per skill, and the `hold:Plain` rule. hope's and hunch's hooks answer in the chat, not in a band.

```bash
opencode plugin add 'github:saadshahd/moo.md#main'
```

#### Codex, Cursor, Copilot, Gemini CLI

When your home folder holds `.codex`, `.cursor`, `.copilot`, or `.gemini`, copies skills into `~/.agents/skills` via [skills.sh](https://skills.sh/saadshahd/moo.md):

```bash
npx --yes skills@latest add saadshahd/moo.md/hope --global --agent universal --skill '*' --yes
npx --yes skills@latest add saadshahd/moo.md/hold --global --agent universal --skill '*' --yes
npx --yes skills@latest add saadshahd/moo.md/hunch --global --agent universal --skill '*' --yes
```

`hope` and `hold` arrive whole (their skills call each other by name) as editable, unprefixed files (`intent`, `grasp`). Re-running replaces local edits.

#### Other agents (Windsurf, Goose) or `sound`

```bash
npx skills@latest add saadshahd/moo.md
```

</details>

### Grow a seed

```
/hope:compose <your seed>
/hope:compose <your seed> /your-domain-skill
```

Or run a move straight: `/hope:intent <seed>`, `/hope:shape <intent>` (drop `hope:` on file-copy agents).

## Reading

- [What the hell is taste?!](https://saadshahd.github.io/blog/what-the-hell-is-taste/): everyone says taste is what's left for us since agents do the work; fine, then what is it?
- [The Engineer's Anxiety at the Penalty Kick](https://saadshahd.github.io/blog/the-engineers-anxiety-at-the-penalty-kick/): "Ownership without comprehension is just a signature."
- [One Flew Over the Context Window](https://saadshahd.github.io/blog/one-flew-over-the-context-window/): what the agent never carries between sessions.
