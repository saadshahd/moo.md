# hope

Say what you want in your own rough words. hope helps your agent find what you mean, choose an approach and hand the work back in a form you can own.

Part of [moo](https://github.com/saadshahd/moo.md) — mind on outcome.

## What you get

- **Clear asks**: `intent`, `clarify`, `elicit` and `interrogate` turn a rough ask into a work order.
- **Better choices**: `shape`, `consult`, `premortem`, `judge` and `hammock` put trade-offs in front of you before you commit.
- **Work you can leave running**: `target`, `freeze`, `router` and `fly` set how unwatched or parallel work runs.
- **A readable handback**: `brief`, `explain` and `readback`.

## Before you install

hope also runs hooks. In Claude Code:

- Each session gets a short rule on when to ask you and when to go ahead.
- After a turn that edits files in your repo, a second model reads them against your
  own `CLAUDE.md` rules. Findings wait behind a button until you accept or reject them.
  These model calls count against your plan.
- A planner that reads each message before your agent does is **off** until you turn
  it on. Each message then costs one more model call and waits for it.

## Install

In Claude Code:

```sh
claude plugin marketplace add saadshahd/moo.md
claude plugin install hope@moo.md --scope user
```

Then run `/reload-plugins` in any open session.

For Codex, Antigravity, opencode and other agents, see the
[install page](https://saadshahd.github.io/moo.md/install/). Its one-line script installs this plugin with the core pack.

## Example

```
/hope:intent The build server is running out of disk space; what can we clean safely?
```

In the recorded run, hope found that the build runner leaked about 12 GB of worktrees a
day. It set cleaning up against fixing the leak, then wrote the order:

- **Ask:** reclaim idle worktrees and build caches, and stop the runner leaking new ones.
- **Bar:** dry run by default, no active worktree touched, free space stops dropping
  across 3 runs.
- **Not:** delete unpushed branches, or delete from a stale snapshot.

[More on hope](https://saadshahd.github.io/moo.md/start/intent/) · [License](https://github.com/saadshahd/moo.md/blob/main/hope/LICENSE)
