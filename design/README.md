# design

Design moves for interfaces, motion, icons and design systems. No preset or palette ships inside.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- `/design:design` designs a new screen from a brief.
- `/design:fix-design` finds what is wrong from evidence, then fixes it in order.
- Each move also works alone, and ends on a check your agent can read back.

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install design@moo.md --scope user
```

This also installs [hope](https://github.com/saadshahd/moo.md/tree/main/hope), which design depends on.

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). To add this plugin, end its
one-line script with `| sh -s -- --plugins design`.

## Example

```
/design:picture-goal The hero of the moo.md site, as rendered at desktop width.
```

picture-goal redrew the hero on a copy of the live page and set it beside today's. It
returned six numbered gaps, each traced to its lines. The largest: the headline promises a
choice and the picture shows none.

[More on design](https://saadshahd.github.io/moo.md/parts/design/) · [License](https://github.com/saadshahd/moo.md/blob/main/design/LICENSE)
