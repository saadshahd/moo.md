[![skills.sh](https://skills.sh/b/saadshahd/moo.md)](https://skills.sh/saadshahd/moo.md)

# moo.md (*mind on outcome*)

So you don't sit mooing and stamping the agent's mediocre average choice.

![A Claude Code session on a sample shop: /hope:compose names its skill order, runs freeze, deepen, widen and anchor, then reports why seven orders were charged twice](assets/compose.gif)

*One real run on a sample shop, 161 seconds cut to 14: `/hope:compose` names the order, then runs the four skills the request lists.*

```sh
curl -fsSL https://roundup.sh/moo | sh
```

Have your own skills? [Run them with moo](https://saadshahd.github.io/moo.md/chains/bring-your-own-skills/).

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

https://github.com/user-attachments/assets/30c1ab90-5620-4e0f-ba9e-ccdfc6dc7665

## The marketplace

`hope`, `hold` and `hunch` fit any work. The rest each serve one kind: saying it so a listener gets it (`structure`), code taste (`sound`), film, 3D and music (`craft`) and interfaces (`design`).

| Plugin | Does |
| --- | --- |
| **hope** | Decide & compose (`compose`, `intent`, `shape`, `consult`, `freeze`, `router`, …) |
| **hold** | Own it at your pace (`learn`, `land`, `read-around`, `commit-then-reveal`, `held-check`, …) + `hold:Plain` short replies |
| **hunch** | *(optional)* Experimental moves & guards (`pin`, `statechart`, `tend`, …). Graduates or dies. |
| **structure** | Say it so a listener gets it (`say`) + a Pad sketch when a drawing lands it faster (`sketch`) |
| **sound** | *(optional, code)* Repo-matched code taste rules + live tool finder (`find`, `stack`) |
| **craft** | *(optional, film, 3D, music, motion)* Composable craft moves, no packed style (`make`, `split-reference`, `lock-anchor`, `preview-ladder`, `measure-delivered`, …) |
| **design** | *(optional, interfaces, motion, systems)* Composable design moves, no packed style (`design`, `fix-design`, `gate-motion`, `decide-states`, …) |

Full catalog & demos: [saadshahd.github.io/moo.md](https://saadshahd.github.io/moo.md/) · [Bring your own skills](https://saadshahd.github.io/moo.md/chains/bring-your-own-skills/)

## Install (30 seconds)

```bash
curl -fsSL https://roundup.sh/moo | sh
```

Detects your agent (Claude Code, Antigravity, Codex, Cursor, Copilot, Gemini CLI, opencode) and installs the core pack. To add packs or single plugins, name them, separated by commas:

```sh
curl -fsSL https://roundup.sh/moo | sh -s -- --plugins eng,design
```

| Pack | Installs |
| --- | --- |
| `core` (default) | `hope`, `hold`, `structure` |
| `eng` | core + `sound`, `hunch` |
| `ui` | core + `design` |
| `media` | core + `craft` |
| `all` | all seven |

A re-run updates every moo plugin you installed earlier and removes none. opencode always gets every moo plugin, as one plugin, whatever `--plugins` names.

<details>
<summary><strong>What this runs (per agent)</strong></summary>

The command blocks show all seven plugins, as `--plugins all` installs them. The core pack runs the same commands for `hope`, `hold` and `structure` only.

#### Claude Code

Installs the [plugins](https://code.claude.com/docs/en/plugins) you chose + `hold:Plain`. Open sessions need `/reload-plugins`. Shown for all seven plugins:

```bash
claude plugin marketplace add saadshahd/moo.md#<release commit>
claude plugin marketplace update moo.md
claude plugin install hope@moo.md --scope user
claude plugin install hold@moo.md --scope user
claude plugin install hunch@moo.md --scope user
claude plugin install craft@moo.md --scope user
claude plugin install structure@moo.md --scope user
claude plugin install design@moo.md --scope user
claude plugin install sound@moo.md --scope user
claude plugin update hope@moo.md
claude plugin update hold@moo.md
claude plugin update hunch@moo.md
claude plugin update craft@moo.md
claude plugin update structure@moo.md
claude plugin update design@moo.md
claude plugin update sound@moo.md
```

Edits `~/.claude/settings.json` (keeping every other key) to set `"outputStyle": "hold:Plain"` and pin `moo.md` to the release commit that `site/public/install.sh` names.

#### Antigravity

Installs the same plugins via `agy plugin install`, with `fresh-reader` and the `hold:Plain` rule.

```bash
# per plugin: its release archive, installed only if the sha256 matches
curl -fsSL https://github.com/saadshahd/moo.md/releases/download/hope@<version>/hope-<version>.tar -o hope-<version>.tar
echo "<sha256>  hope-<version>.tar" | shasum -a 256 --check
tar -xf hope-<version>.tar
agy plugin install ./hope
```

`<release commit>`, `<version>` and `<sha256>` are the pins in [`site/public/install.sh`](site/public/install.sh). Each archive carries a build attestation: `gh attestation verify <archive> --repo saadshahd/moo.md`.

If `~/.agents/skills` copies also land on the same machine, adds their names to `exclude` in `~/.gemini/config/skills.json` so each skill lists once (keeping other keys). Watch for collisions if you own a skill with the same folder name.

#### Codex

Installs the same plugins natively from the repo's `moo-md` marketplace, with `fresh-reader` copied to `~/.codex/agents` and skill descriptions turned on (Codex omits them by default, and moo's skills are picked by them). Open `/hooks` in Codex once to trust moo's hooks. Shown for all seven plugins:

```bash
codex plugin marketplace add saadshahd/moo.md --ref <release commit>
codex plugin marketplace upgrade moo-md
codex plugin add hope@moo-md
codex plugin add hold@moo-md
codex plugin add hunch@moo-md
codex plugin add craft@moo-md
codex plugin add structure@moo-md
codex plugin add design@moo-md
codex plugin add sound@moo-md
codex features disable omit_skill_descriptions
```

Skills are called `$hope:intent`; Codex does not resolve a bare `$intent`. If `~/.agents/skills` copies also land, adds a disabled `[[skills.config]]` entry per copy to `~/.codex/config.toml` so each skill lists once.

#### opencode

Installs every moo plugin, whatever `--plugins` names, as one [opencode plugin](https://opencode.ai/docs/plugins), with `fresh-reader`, a `/<skill>` command per skill, and the `hold:Plain` rule. hope's and hunch's hooks answer in the chat, not in a band, and need opencode 2.

```bash
opencode plugin add 'github:saadshahd/moo.md#<release commit>'
```

#### Codex, Cursor, Copilot, Gemini CLI

When your home folder holds `.codex`, `.cursor`, `.copilot`, or `.gemini`, copies the skills of the plugins you chose into `~/.agents/skills` via [skills.sh](https://skills.sh/saadshahd/moo.md). Shown for all seven plugins:

```bash
# after unpacking each verified release archive, as in the Antigravity steps
npx --yes skills@1.11.0 add ./hope --global --agent universal --skill '*' --yes
npx --yes skills@1.11.0 add ./hold --global --agent universal --skill '*' --yes
npx --yes skills@1.11.0 add ./hunch --global --agent universal --skill '*' --yes
npx --yes skills@1.11.0 add ./craft --global --agent universal --skill '*' --yes
npx --yes skills@1.11.0 add ./structure --global --agent universal --skill '*' --yes
npx --yes skills@1.11.0 add ./design --global --agent universal --skill '*' --yes
npx --yes skills@1.11.0 add ./sound --global --agent universal --skill '*' --yes
```

`hope` and `hold` arrive whole (their skills call each other by name) as editable, unprefixed files (`intent`, `learn`). Re-running replaces local edits.

#### Other agents (Windsurf, Goose)

```bash
npx skills@1.11.0 add saadshahd/moo.md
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
