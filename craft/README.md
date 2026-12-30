# craft

Working moves for film, 3D, music and motion. No style ships inside: the taste stays yours.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- `/craft:make` plans a brief and runs the moves the piece needs.
- Each move also works alone: split a reference into what you take from it, preview
  cheaply before the full render, measure the file that ships.

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install craft@moo.md --scope user
```

This also installs [hope](https://github.com/saadshahd/moo.md/tree/main/hope), which craft depends on.

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). To add this plugin, end its
one-line script with `| sh -s -- --plugins craft`.

## Example

A session was asked for an 84-second video for X on why to use moo.md and how to start.
`/craft:make` planned it, and each media move ran through that plan. Most checks held;
the preview steps and the layer bands were still open at export.

[More on craft](https://saadshahd.github.io/moo.md/parts/craft/) · [License](https://github.com/saadshahd/moo.md/blob/main/craft/LICENSE)
