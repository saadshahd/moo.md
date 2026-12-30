# structure

Say it so your listener gets it.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- `/structure:say` takes your notes, your draft, or what you said and how it was taken.
  It finds the point, splits what happened from your story, and hands back full sentences.
- `/structure:sketch` draws one sketch when a drawing lands a point faster than text. It
  draws in a Pad, so it needs [roundup](https://roundup.sh).

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install structure@moo.md --scope user
```

This also installs [hope](https://github.com/saadshahd/moo.md/tree/main/hope), which structure depends on.

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). Its one-line script installs this plugin with the core pack.

## Example

A user ran `/structure:say` on three takes of a talk. The first opened with "it's very
straightforward", stopped early and rushed past the hard part. say handed the fixes back
as full sentences. Fixes handed back as sentences came back as sentences in the next take;
fixes handed back as notes came back as fragments read aloud. This was seen once.

[More on structure](https://saadshahd.github.io/moo.md/parts/structure/) · [License](https://github.com/saadshahd/moo.md/blob/main/structure/LICENSE)
