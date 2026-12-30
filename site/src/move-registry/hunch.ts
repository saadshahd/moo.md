import type { MoveMeta } from "../move-registry";

export const HUNCH_MOVES: MoveMeta[] = [
  // ── hunch · Agents ──────────────────────────────────────────────────
  {
    id: "hunch/fly",
    slug: "fly",
    plugin: "hunch",
    signature: "work order -> work",
    claudeInvoke: "/hunch:fly",
    routedBy: [],
    summary:
      "Split one goal across agents that run at once. It ends only when you confirm each part.",
    whenShort:
      "parallel agents, worktrees, swarm, concurrent work, multi-agent flight",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "moves/router",
        why: "dispatch and verify pieces turn by turn in chat",
      },
      { id: "moves/brief", why: "brief the merged result for a decider" },
    ],
  },
  {
    id: "hunch/pin",
    slug: "pin",
    plugin: "hunch",
    signature: "facts -> prompt",
    claudeInvoke: "/hunch:pin",
    routedBy: [],
    summary: "Copy settled facts word for word into another agent's prompt.",
    whenShort: "subagent context, settled facts, prompt handoff, prevent drift",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "moves/router", why: "writes and dispatches subagent prompts" },
      {
        id: "moves/readback",
        why: "test the whole subagent prompt with a fresh reader",
      },
    ],
  },
  {
    id: "hunch/smooth",
    slug: "smooth",
    plugin: "hunch",
    signature: "history -> fix",
    claudeInvoke: "/hunch:smooth",
    routedBy: [],
    runtimeNote:
      "Claude Code only (reads transcripts, reverts, and review comments).",
    summary:
      "Count what slowed agents down, from transcripts, reverts and review comments. Leave one fix on a branch.",
    whenShort:
      "nightly job, recurring friction, workflow bottleneck, transcripts",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "hunch/raise",
    slug: "raise",
    plugin: "hunch",
    signature: "correction -> enforcement",
    claudeInvoke: "/hunch:raise",
    routedBy: ["hunch/smooth", "hunch/ablate"],
    summary:
      "Put a correction that keeps coming back in code, a check or a skill before CLAUDE.md.",
    whenShort:
      "new CLAUDE.md rule, AGENTS.md rule, repeated review comment, agent repeats a mistake, same bug again",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/ratchet-count",
        why: "a new check has too many existing violations to clear at once",
      },
    ],
  },
  {
    id: "hunch/ablate",
    slug: "ablate",
    plugin: "hunch",
    signature: "rule -> verdict",
    claudeInvoke: "/hunch:ablate",
    routedBy: ["hunch/rival"],
    summary:
      "Run real tasks with and without a rule, and keep it only if its absence hurts.",
    whenShort:
      "costly rule, questioned skill line, prompt section, rule bankruptcy, ablation",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "hunch/raise",
        why: "the rule earns its place and a check could carry it",
      },
      {
        id: "hunch/rival",
        why: "the whole thing is in doubt, not one rule of it",
      },
    ],
  },
  {
    id: "hunch/rival",
    slug: "rival",
    plugin: "hunch",
    signature: "thing -> verdict",
    claudeInvoke: "/hunch:rival",
    routedBy: ["hunch/ablate"],
    summary:
      "Build the cheapest thing that would replace yours and run both on one real task.",
    whenShort:
      "what would replace this, competitor, head to head, still worth building, simpler way",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "hunch/ablate",
        why: "one rule of it is in doubt, not the whole",
      },
    ],
  },
  {
    id: "hunch/statechart",
    slug: "statechart",
    plugin: "hunch",
    signature: "flow -> bugs",
    claudeInvoke: "/hunch:statechart",
    routedBy: [],
    runtimeNote: "Needs bun (runs everystate via bunx).",
    summary: "Model a flow as states, check its rules, chart the bugs found.",
    whenShort:
      "state machine, implicit state, protocol, retry loop, race condition, TLA+, formal verification",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "sound/find",
        why: "pick a verifier or proof tool when the question is not event order",
      },
      {
        id: "moves/target",
        why: "use a model checker as the strongest check for order promises",
      },
    ],
  },
  {
    id: "hunch/walk",
    slug: "walk",
    plugin: "hunch",
    signature: "diff -> ordered steps",
    claudeInvoke: "/hunch:walk",
    routedBy: [],
    runtimeNote: "Needs bun.",
    summary: "Explain a code change in short steps and list what they skip.",
    whenShort:
      "walk me through a diff, commit, branch, pull request, what did the agent change",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "hold/conceptual-order",
        why: "order any other thing by its ideas, not only a diff",
      },
      { id: "moves/judge", why: "get a verdict on the change" },
    ],
  },
  {
    id: "hunch/problem",
    slug: "problem",
    plugin: "hunch",
    signature: "feature ask -> problem card",
    claudeInvoke: "/hunch:problem",
    routedBy: ["hunch/hammock"],
    summary:
      "Flip a feature list or specified solution into a peer-ready problem card.",
    whenShort:
      "feature list, customer asked for a solution, state the problem, unknowns",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "moves/reframe", why: "shift a stuck step or artifact framing" },
      { id: "moves/freeze", why: "pin live facts separately from guesses" },
    ],
  },
  {
    id: "hunch/prior-art",
    slug: "prior-art",
    plugin: "hunch",
    signature: "problem -> input sheet",
    claudeInvoke: "/hunch:prior-art",
    routedBy: ["hunch/hammock"],
    summary:
      "Survey existing solutions and their deficits before designing.",
    whenShort:
      "more input, prior art, other solutions, primary sources, survey space",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "sound/find", why: "pick an installable tool or library" },
      { id: "moves/dig", why: "work the real problem in a small model" },
    ],
  },
  {
    id: "hunch/tradeoffs",
    slug: "tradeoffs",
    plugin: "hunch",
    signature: "problem -> comparison card",
    claudeInvoke: "/hunch:tradeoffs",
    routedBy: ["hunch/hammock"],
    summary:
      "Compare two or more distinct designs with deficits and internal fixes.",
    whenShort:
      "tradeoffs, two options, compare solutions, attributes and deficits",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "moves/dissolve", why: "keep both sides of a forced tradeoff" },
      { id: "start/consult", why: "add expert lenses to sharpen a choice" },
    ],
  },
  {
    id: "hunch/concept-review",
    slug: "concept-review",
    plugin: "hunch",
    signature: "design -> review card",
    claudeInvoke: "/hunch:concept-review",
    routedBy: ["hunch/hammock", "hunch/stress-test"],
    summary:
      "Package a pre-code decision for fast peer critique with cold readback.",
    whenShort:
      "concept review, pre-code review, align peers before coding",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "moves/readback", why: "check the card with a cold reader" },
      { id: "moves/brief", why: "summarize finished commits after coding" },
    ],
  },
  {
    id: "hunch/stress-test",
    slug: "stress-test",
    plugin: "hunch",
    signature: "build -> verdict",
    claudeInvoke: "/hunch:stress-test",
    routedBy: ["hunch/hammock"],
    summary:
      "Check a built result back against the stated problem and worst cases.",
    whenShort:
      "stress test, solved vs avoided, edge cases, new problems, post-build",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "moves/judge", why: "rule on one claim with cited evidence" },
      { id: "hunch/rival", why: "test against the cheapest alternative" },
    ],
  },
  {
    id: "hunch/hammock",
    slug: "hammock",
    plugin: "hunch",
    signature: "ask -> peer-ready artifacts",
    claudeInvoke: "/hunch:hammock",
    routedBy: [],
    summary:
      "Guide solo problem-led thinking from framing through stress-testing.",
    whenShort:
      "hammock, team autonomy, problem-first flow, human shape, machine gate",
    hasDemo: false,
    shown: true,
    pairs: [
      { id: "start/compose", why: "compose any set of moves without stages" },
      { id: "hunch/problem", why: "start by flipping a feature ask" },
    ],
  },
];
