# sound

Code taste your agent can follow, and the right tool picked from live sources rather than memory.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- `/sound:setup` reads your repo and installs only the taste rules your code gives a
  reason for, into `.claude/sound/`. The rules are yours to edit.
- `/sound:review` checks a staged diff or a commit range against those rules.
- `/sound:find` names a tool for a need, from sources it fetches live.
- `/sound:stack` finds tools for the steps you still do by hand.

## Before you install

`find` and `stack` read the web. `setup` adds files to your repo.

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install sound@moo.md --scope user
```

This also installs [hope](https://github.com/saadshahd/moo.md/tree/main/hope), which sound depends on.

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). To add this plugin, end its
one-line script with `| sh -s -- --plugins sound`.

## Example

```
/sound:find Need a fast CLI to verify all internal and external links in our built static HTML directory.
```

sound rejected the tool it remembered, `broken-link-checker`, as archived with stale
dependencies. It picked [lychee](https://github.com/lycheeverse/lychee): runs offline or
online, reports JSON and exit codes, ships signed releases.

[More on sound](https://saadshahd.github.io/moo.md/parts/sound/) · [License](https://github.com/saadshahd/moo.md/blob/main/sound/LICENSE)
