import type { MoveMeta } from "../move-registry";

export const SOUND_MOVES: MoveMeta[] = [
  // ── sound · Code taste (optional · code-specific) ─────────────────────────
  {
    id: "sound/setup",
    slug: "setup",
    plugin: "sound",
    signature: "repo -> rule",
    claudeInvoke: "/sound:setup",
    routedBy: [],
    summary: "Install code rules that fit the repo's stack.",
    whenShort:
      "install code taste, repo rules, linter setup, oxlint, eslint, pre-commit gates",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "sound/prime",
        why: "load the installed rules before editing code",
      },
      {
        id: "sound/review",
        why: "check diffs or sweep tests and comments against them",
      },
      {
        id: "sound/stack",
        why: "find tools for manual steps in the same repo",
      },
    ],
  },
  {
    id: "sound/prime",
    slug: "prime",
    plugin: "sound",
    signature: "task -> rule",
    claudeInvoke: "/sound:prime",
    routedBy: [],
    summary: "Load the rules for the code you are about to touch.",
    whenShort:
      "before coding, load taste rules, coding standards, architecture rules",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "sound/setup", why: "no .claude/sound/ directory exists yet" },
      { id: "sound/review", why: "audit the resulting diff against the rules" },
    ],
  },
  {
    id: "sound/review",
    slug: "review",
    plugin: "sound",
    signature: "diff -> verdict",
    claudeInvoke: "/sound:review",
    routedBy: [],
    summary: "Check a diff against the rules.",
    whenShort:
      "code review, pre-commit, staged diff, prune tests, audit comments, complexity",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "sound/setup",
        why: "install or refresh the rules being reviewed against",
      },
      {
        id: "sound/prime",
        why: "follow rules up front before writing the diff",
      },
      {
        id: "moves/judge",
        why: "need a single verdict on a specific claim outside taste rules",
      },
    ],
  },
  {
    id: "sound/find",
    slug: "find",
    plugin: "sound",
    signature: "need -> tools",
    claudeInvoke: "/sound:find",
    routedBy: ["sound/stack", "hunch/statechart"],
    summary:
      "Search live package and tool registries for one need and score the candidates.",
    whenShort:
      "pick library, choose CLI, find MCP server, compare packages, tool search",
    hasDemo: false,
    shown: true,
    pairs: [
      { id: "sound/stack", why: "run find across every manual step in a repo" },
      {
        id: "moves/judge",
        why: "verify a claim about a tool already in the repo",
      },
    ],
  },
  {
    id: "sound/stack",
    slug: "stack",
    plugin: "sound",
    signature: "repo -> tools",
    claudeInvoke: "/sound:stack",
    routedBy: [],
    summary: "Find a tool for each manual step in the repo.",
    whenShort:
      "automate manual steps, repo tooling audit, CLAUDE.md tools section",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "sound/find", why: "search for a tool for one specific need" },
      { id: "sound/setup", why: "install code taste rules alongside tools" },
    ],
  },
];
