# hunch

Experiments, tried here before they earn a place in hope or sound. Each one graduates or dies, so expect change.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- `/hunch:walk` walks you through a code change in short steps and lists what they skip.
- `/hunch:statechart` checks the rules of a flow over every order of events.
- `/hunch:problem`, `/hunch:tradeoffs` and `/hunch:stress-test` for hard engineering problems.
- Hooks that keep your open questions above the prompt.

## Before you install

hunch runs hooks that read your prompts and your agent's replies. Some make small model calls on your plan.

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install hunch@moo.md --scope user
```

This also installs [hope](https://github.com/saadshahd/moo.md/tree/main/hope), which hunch depends on.

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). To add this plugin, end its
one-line script with `| sh -s -- --plugins hunch`.

## Example

```
/hunch:walk Walk me through f658f400.
```

A commit of five hunks became two steps: "Key change: a changed ask gets a new plan" and
"Context: compose plans again and keeps the finished work". Under "Not covered" it listed
the version bumps in three `plugin.json` files.

[More on hunch](https://saadshahd.github.io/moo.md/parts/hunch/) · [License](https://github.com/saadshahd/moo.md/blob/main/hunch/LICENSE)
