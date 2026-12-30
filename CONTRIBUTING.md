# Contributing to moo

Issues and pull requests are welcome at [saadshahd/moo.md](https://github.com/saadshahd/moo.md).

## Before you build

A change serves at least one of the outcomes in
[PHILOSOPHY.md](https://github.com/saadshahd/moo.md/blob/main/PHILOSOPHY.md). Open an issue first for a new skill,
hook or plugin. Deleting beats rewriting, and rewriting beats adding.

## Where the rules are

| You are changing | Read |
| --- | --- |
| Any file here | [CLAUDE.md](https://github.com/saadshahd/moo.md/blob/main/CLAUDE.md) |
| A skill, hook or runtime file | [moo-authoring](https://github.com/saadshahd/moo.md/blob/main/.claude/skills/moo-authoring/SKILL.md) |

## Check your change

You need the Claude Code CLI, Node 22 and Bun. Validate the plugin you touched and run
its tests:

```sh
claude plugin validate --profile directory --strict hope
claude plugin test hope
bash site/tools/check-manifests.sh
bash site/tools/check-skill-pages.sh
```

`claude plugin test` covers the plugins with function hooks, `hope` and `hunch`.
[free-tests.yml](https://github.com/saadshahd/moo.md/blob/main/.github/workflows/free-tests.yml) holds the full list
that runs on every pull request. None of it needs an API key.

## Release a plugin

- The version lives in `<plugin>/.claude-plugin/plugin.json` only, and follows semver.
  Its Codex and Antigravity manifests must agree with it.
- The release commit is the record: subject `<plugin> <version>: <what changed>`, plus a
  line in [CHANGELOG.md](https://github.com/saadshahd/moo.md/blob/main/CHANGELOG.md). There are no changesets.
- Merging to `main` publishes.
  [release.yml](https://github.com/saadshahd/moo.md/blob/main/.github/workflows/release.yml) tags
  `<plugin>@<version>`, attaches the archive with its build attestation, and pins it in
  the installer. Do not edit those pins by hand.

## Security

See [SECURITY.md](https://github.com/saadshahd/moo.md/blob/main/SECURITY.md).

By contributing you agree that your work is under the
[MIT License](https://github.com/saadshahd/moo.md/blob/main/LICENSE).
