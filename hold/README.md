# hold

Understand what your agent made, well enough to explain it with the agent out of the room.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- `/hold:learn` walks you through a change, a paper or a system, and has you predict
  each step before you see it.
- `/hold:land` builds a stepped deck so an audience keeps one thing.
- The `hold:Plain` output style: short replies, the next action first.

## Before you install

Installing hold switches your reply style to `hold:Plain` while the plugin is enabled.

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install hold@moo.md --scope user
```

This also installs [hope](https://github.com/saadshahd/moo.md/tree/main/hope), which hold depends on.

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). Its one-line script installs this plugin with the core pack.

## Example

```
/hold:learn Walk me through commit 96d04268 before I accept it — I didn't write it.
```

hold shows the world around the commit, its goal on toy data, then each idea in order. It
asks for your prediction before each step and has you say it back at the end. You get one
page, kept outside your repo.

[More on hold](https://saadshahd.github.io/moo.md/parts/hold/) · [License](https://github.com/saadshahd/moo.md/blob/main/hold/LICENSE)
