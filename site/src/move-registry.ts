export type PluginId =
  "hope" | "hold" | "hunch" | "sound" | "structure" | "craft" | "design";

export type RelatedMove = {
  /** Doc entry id, e.g. "moves/clarify", "start/intent", "hold/grasp". */
  id: string;
  /** Short reason to jump there. */
  why: string;
};

export type MoveMeta = {
  /** Doc entry id (matches src/content/docs/<id>.mdx). */
  id: string;
  /** Bare skill name as in SKILL.md frontmatter. */
  slug: string;
  /** Plugin that ships this move. */
  plugin: PluginId;
  /** Ramda-style transformation signature. */
  signature: string;
  /** Invocation in Claude Code and Antigravity. */
  claudeInvoke: string;
  /** Skill name in ~/.agents/skills for skills.sh file-copy agents. */
  fileCopyInvoke: string;
  /** Moves whose SKILL.md routes to this move. */
  routedBy: string[];
  /** Optional runtime note (e.g. Claude Code only). */
  runtimeNote?: string;
  /** One-line description for the index and search. */
  summary: string;
  /** Situation keywords for instant filtering. */
  whenShort: string;
  /** True when a visitor would type this move themselves; every other move is one the agent calls on its own. */
  shown: boolean;
  /** True when the page includes an on-demand recorded <Demo>. */
  hasDemo: boolean;
  /** Ramda-style "See also" links. */
  pairs: RelatedMove[];
};

export const PLUGIN_INFO: Record<
  PluginId,
  {
    name: string;
    badge?: string;
  }
> = {
  hope: {
    name: "hope",
  },
  hold: {
    name: "hold",
  },
  hunch: {
    name: "hunch",
  },
  sound: {
    name: "sound",
    badge: "optional · code-specific",
  },
  structure: {
    name: "structure",
    badge: "optional · communication",
  },
  craft: {
    name: "craft",
    badge: "optional · film, 3D, music, motion",
  },
  design: {
    name: "design",
    badge: "optional · interface design",
  },
};

/** The parts of a signature such as "seed -> work order", in order. */
export const signatureParts = (signature: string) =>
  signature.split(/\s*(?:→|->)\s*/).filter(Boolean);

export const signatureEnds = (signature: string) => {
  const parts = signatureParts(signature);
  return { input: parts[0], output: parts[parts.length - 1] };
};

export const MOVES: MoveMeta[] = [
  // ── hope · Start ──────────────────────────────────────────────────────────
  {
    id: "start/intent",
    slug: "intent",
    plugin: "hope",
    signature: "seed -> work order",
    claudeInvoke: "/hope:intent",
    fileCopyInvoke: "intent",
    routedBy: ["shape", "deepen", "compose"],
    summary: "Turn a rough ask into a clear work order.",
    whenShort: "rough ask, unspoken goal, ambiguous request, before planning",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "moves/clarify", why: "words read two ways" },
      { id: "moves/elicit", why: "you know it but cannot say it yet" },
      {
        id: "moves/reframe",
        why: "ask names a step or artifact, not the outcome",
      },
      { id: "moves/deepen", why: "raise the work order to an expert bar" },
      { id: "moves/readback", why: "check the work order with a fresh reader" },
      { id: "start/shape", why: "what is settled; pick the path next" },
    ],
  },
  {
    id: "start/shape",
    slug: "shape",
    plugin: "hope",
    signature: "work order -> path",
    claudeInvoke: "/hope:shape",
    fileCopyInvoke: "shape",
    routedBy: ["intent", "compose"],
    summary: "Decide the approach to build.",
    whenShort:
      "architecture, technology, design, multiple ways to build, technical path",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "start/intent", why: "the ask itself is still rough" },
      { id: "moves/draft", why: "nothing exists yet to react to" },
      { id: "moves/dissolve", why: "every way gives up something wanted" },
      { id: "moves/dig", why: "choice turns on how the subject behaves" },
      {
        id: "moves/judge",
        why: "a claim about an existing option needs a verdict",
      },
      {
        id: "moves/inversion",
        why: "turn failure routes into path constraints",
      },
    ],
  },
  {
    id: "start/consult",
    slug: "consult",
    plugin: "hope",
    signature: "seed -> expert ideas",
    claudeInvoke: "/hope:consult",
    fileCopyInvoke: "consult",
    routedBy: ["compose", "deepen", "dissolve"],
    summary: "Get three to five ideas from named experts on a stuck choice.",
    whenShort:
      "tradeoff, stuck choice, second opinion, expert perspectives, blind spots",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "moves/judge", why: "you want a verdict on something that exists" },
      {
        id: "moves/interrogate",
        why: "you want a committed proposal attacked",
      },
      { id: "moves/deepen", why: "you want a higher bar, not more options" },
    ],
  },
  {
    id: "start/compose",
    slug: "compose",
    plugin: "hope",
    signature: "seed -> skill plan",
    claudeInvoke: "/hope:compose",
    fileCopyInvoke: "compose",
    routedBy: [],
    summary: "Pick the skills an ask needs, then run each when its turn comes.",
    whenShort:
      "multiple skills, multi-stage ask, chain skills, orchestrate session",
    hasDemo: true,
    shown: false,
    pairs: [
      { id: "moves/clarify", why: "the ask reads two ways before composing" },
      { id: "start/intent", why: "start by sharpening a single rough ask" },
    ],
  },

  // ── hope · The ask ────────────────────────────────────────────────────────
  {
    id: "moves/clarify",
    slug: "clarify",
    plugin: "hope",
    signature: "seed -> ask",
    claudeInvoke: "/hope:clarify",
    fileCopyInvoke: "clarify",
    routedBy: [
      "intent",
      "shape",
      "compose",
      "target",
      "freeze",
      "elicit",
      "draft",
    ],
    summary: "Turn words with two readings into one confirmed ask.",
    whenShort:
      "ambiguous wording, two interpretations, double-readable, misunderstand",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/elicit",
        why: "you hold something no reading of your words captures",
      },
      {
        id: "moves/interrogate",
        why: "the ask is concrete and its decisions need testing",
      },
      {
        id: "start/intent",
        why: "the whole ask is rough, not just one phrase",
      },
    ],
  },
  {
    id: "moves/elicit",
    slug: "elicit",
    plugin: "hope",
    signature: "seed -> facts",
    claudeInvoke: "/hope:elicit",
    fileCopyInvoke: "elicit",
    routedBy: [
      "intent",
      "shape",
      "target",
      "clarify",
      "explain",
      "draft",
      "interrogate",
    ],
    summary:
      "Draw out what you know but cannot yet state, as facts in your words.",
    whenShort:
      "hard to articulate, tacit knowledge, vague preference, taste, reaction",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "moves/clarify", why: "you said it, but the words read two ways" },
      {
        id: "moves/explain",
        why: "you are missing a settled fact, not holding one",
      },
      { id: "moves/draft", why: "you need a concrete prototype to mark up" },
    ],
  },
  {
    id: "moves/explain",
    slug: "explain",
    plugin: "hope",
    signature: "facts -> visuals",
    claudeInvoke: "/hope:explain",
    fileCopyInvoke: "explain",
    routedBy: ["intent", "shape", "elicit", "reframe", "shift", "judge", "dig"],
    summary: "Show one settled fact as a few small visuals.",
    whenShort:
      "don't understand, walkthrough, mental model, how does this work, diagram",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "moves/elicit", why: "you hold it but cannot put it into words" },
      { id: "moves/judge", why: "you want a verdict, not an explanation" },
      {
        id: "hold/learn",
        why: "one short view is not enough; build a quiz or toy",
      },
    ],
  },

  // ── hope · The bar ────────────────────────────────────────────────────────
  {
    id: "moves/deepen",
    slug: "deepen",
    plugin: "hope",
    signature: "work order -> bar",
    claudeInvoke: "/hope:deepen",
    fileCopyInvoke: "deepen",
    routedBy: ["intent", "shape", "compose"],
    summary: "Hold a work order to a top practitioner's bar.",
    whenShort:
      "raise quality, higher standard, missing method, outside check, deeper not bigger",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "start/intent", why: "the ask is still rough" },
      {
        id: "start/consult",
        why: "you want more options to pick from, not a higher bar",
      },
      { id: "moves/target", why: "lock the bar into a mechanical contract" },
    ],
  },
  {
    id: "moves/widen",
    slug: "widen",
    plugin: "hope",
    signature: "cases -> rule",
    claudeInvoke: "/hope:widen",
    fileCopyInvoke: "widen",
    routedBy: ["compose", "anchor", "reduce", "dig"],
    summary:
      "Gather real cases and write the one rule that covers the most unseen ones.",
    whenShort:
      "generalize bug fix, class of problems, rule too narrow, unseen cases",
    hasDemo: true,
    shown: true,
    pairs: [
      {
        id: "moves/reduce",
        why: "the set is closed and the text should get shorter",
      },
      {
        id: "moves/anchor",
        why: "the rule covers the class but takes judgment to apply",
      },
    ],
  },
  {
    id: "moves/draft",
    slug: "draft",
    plugin: "hope",
    signature: "seed -> draft",
    claudeInvoke: "/hope:draft",
    fileCopyInvoke: "draft",
    routedBy: ["shape", "target", "freeze", "judge"],
    summary: "Build the smallest complete version to react to.",
    whenShort:
      "cannot specify up front, prototype, strawman, mark up, choices surfaced",
    hasDemo: true,
    shown: true,
    pairs: [
      {
        id: "moves/clarify",
        why: "words read two ways before building anything",
      },
      {
        id: "moves/elicit",
        why: "the missing piece lives in you, not a draft",
      },
      {
        id: "moves/judge",
        why: "the thing already exists and needs a verdict",
      },
    ],
  },

  // ── hope · Rewrite ────────────────────────────────────────────────────────
  {
    id: "moves/reframe",
    slug: "reframe",
    plugin: "hope",
    signature: "problem -> new frame",
    claudeInvoke: "/hope:reframe",
    fileCopyInvoke: "reframe",
    routedBy: ["intent", "dissolve"],
    summary:
      "Restate a problem that arrived badly framed, such as a step named instead of the outcome.",
    whenShort:
      "every option loses, ask names a step not outcome, XY problem, stuck framing",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/dissolve",
        why: "the frame is chosen, but a trade-off looks forced",
      },
      { id: "moves/judge", why: "a claim inside the frame needs a verdict" },
      {
        id: "moves/explain",
        why: "the frame holds and you lack a settled fact",
      },
    ],
  },
  {
    id: "moves/anchor",
    slug: "anchor",
    plugin: "hope",
    signature: "rule -> checks",
    claudeInvoke: "/hope:anchor",
    fileCopyInvoke: "anchor",
    routedBy: ["target", "compose", "hunch/ablate"],
    summary: "Rewrite a subjective rule so anyone applies it the same way.",
    whenShort:
      "subjective rule, vague criterion, clean, reasonable, checkable, falsifiable",
    hasDemo: true,
    shown: true,
    pairs: [
      {
        id: "moves/widen",
        why: "the problem is missing cases, not checkability",
      },
      {
        id: "moves/target",
        why: "embed anchored rules in an unwatched run contract",
      },
    ],
  },
  {
    id: "moves/reduce",
    slug: "reduce",
    plugin: "hope",
    signature: "text -> shorter text",
    claudeInvoke: "/hope:reduce",
    fileCopyInvoke: "reduce",
    routedBy: ["widen"],
    summary:
      "Rewrite text as short as it can go while still covering everything it covers.",
    whenShort:
      "too long, bloated doc, compress, tighten spec, shorten without losing meaning",
    hasDemo: true,
    shown: true,
    pairs: [
      {
        id: "moves/widen",
        why: "unseen cases are coming and coverage must grow",
      },
      { id: "moves/anchor", why: "the text is short but still subjective" },
    ],
  },

  // ── hope · Angles ─────────────────────────────────────────────────────────
  {
    id: "moves/inversion",
    slug: "inversion",
    plugin: "hope",
    signature: "work order -> constraints",
    claudeInvoke: "/hope:inversion",
    fileCopyInvoke: "inversion",
    routedBy: ["shape"],
    summary:
      "List the actions that guarantee failure; each negated becomes a constraint.",
    whenShort:
      "goal keeps failing, pre-mortem, failure modes, constraints, guardrails",
    hasDemo: true,
    shown: false,
    pairs: [
      { id: "start/shape", why: "append negated lines as path constraints" },
      {
        id: "moves/interrogate",
        why: "attack a committed proposal's specific decisions",
      },
    ],
  },
  {
    id: "moves/shift",
    slug: "shift",
    plugin: "hope",
    signature: "problem -> distant terms",
    claudeInvoke: "/hope:shift",
    fileCopyInvoke: "shift",
    routedBy: ["dig"],
    summary: "Restate a stuck problem in a distant field's vocabulary.",
    whenShort:
      "going in circles, trapped in vocabulary, fresh metaphor, analogy, blind spot",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/reframe",
        why: "change subject, level, or scope inside the same domain",
      },
      {
        id: "moves/dig",
        why: "build a working model on the real problem instead",
      },
      {
        id: "moves/explain",
        why: "the answer is already settled in home terms",
      },
    ],
  },
  {
    id: "moves/interrogate",
    slug: "interrogate",
    plugin: "hope",
    signature: "path -> defended decisions",
    claudeInvoke: "/hope:interrogate",
    fileCopyInvoke: "interrogate",
    routedBy: ["intent", "clarify", "consult", "judge"],
    summary:
      "Press each decision of a plan you committed to until you can defend it.",
    whenShort:
      "pressure-test plan, challenge proposal, defend decisions, red-team design",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/judge",
        why: "you want a verdict, not to defend the proposal",
      },
      {
        id: "moves/elicit",
        why: "you have not committed yet and hold tacit taste",
      },
      { id: "moves/clarify", why: "the words themselves are ambiguous" },
    ],
  },
  {
    id: "moves/dissolve",
    slug: "dissolve",
    plugin: "hope",
    signature: "problem -> path",
    claudeInvoke: "/hope:dissolve",
    fileCopyInvoke: "dissolve",
    routedBy: ["shape"],
    summary: "Find a path that keeps both sides of a trade-off.",
    whenShort:
      "trade-off, dilemma, either-or, compromise, keep both sides, contradiction",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "moves/reframe",
        why: "every option loses because the problem arrived badly framed",
      },
      {
        id: "start/consult",
        why: "you want named experts' angles on the choice",
      },
      {
        id: "start/shape",
        why: "compare the dissolved design against other paths",
      },
    ],
  },
  {
    id: "moves/dig",
    slug: "dig",
    plugin: "hope",
    signature: "problem -> model",
    claudeInvoke: "/hope:dig",
    fileCopyInvoke: "dig",
    routedBy: ["shape"],
    summary: "Build a working model of the problem and test claims on it.",
    whenShort:
      "no source has the answer, answers without why, build notation, experiment, insight",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "moves/explain",
        why: "a source in reach already holds the answer",
      },
      {
        id: "moves/widen",
        why: "cases are in hand and you need a rule over them",
      },
      {
        id: "moves/shift",
        why: "nothing can be built and the vocabulary is the trap",
      },
    ],
  },

  // ── hope · Hand off ───────────────────────────────────────────────────────
  {
    id: "moves/router",
    slug: "router",
    plugin: "hope",
    signature: "work order -> work",
    claudeInvoke: "/hope:router",
    fileCopyInvoke: "router",
    routedBy: [],
    summary:
      "Hand pieces to subagents and check every result; never do the work yourself.",
    whenShort:
      "delegate work, spawn subagents, protect context window, compaction, verify returns",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/readback",
        why: "check every subagent prompt before dispatch",
      },
      { id: "moves/target", why: "work will run unwatched with an objective" },
      {
        id: "hunch/pin",
        why: "copy settled session facts verbatim into subagent orders",
      },
    ],
  },
  {
    id: "moves/target",
    slug: "target",
    plugin: "hope",
    signature: "work order -> checks",
    claudeInvoke: "/hope:target",
    fileCopyInvoke: "target",
    routedBy: ["router"],
    summary: "Define how unwatched work is judged before it runs.",
    whenShort:
      "unsupervised run, overnight loop, autonomous agent, reward hacking, pass criteria",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/anchor",
        why: "replace subjective pass criteria with mechanical checks",
      },
      {
        id: "moves/judge",
        why: "audit whether the cheapest pass is the real work",
      },
      {
        id: "moves/draft",
        why: "draft the contract with every assumption surfaced",
      },
    ],
  },
  {
    id: "moves/readback",
    slug: "readback",
    plugin: "hope",
    signature: "text -> tested text",
    claudeInvoke: "/hope:readback",
    fileCopyInvoke: "readback",
    routedBy: ["intent", "router"],
    summary:
      "Have a fresh reader restate the text, then fix what they misread.",
    whenShort:
      "handoff prompt, work order, memory note, ambiguity check, fresh eyes",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "start/intent",
        why: "runs readback before handing over a work order",
      },
      {
        id: "moves/router",
        why: "runs readback on every prompt before dispatch",
      },
      {
        id: "moves/reduce",
        why: "shrink verified text without losing coverage",
      },
    ],
  },
  {
    id: "moves/brief",
    slug: "brief",
    plugin: "hope",
    signature: "work -> brief",
    claudeInvoke: "/hope:brief",
    fileCopyInvoke: "brief",
    routedBy: [],
    summary:
      "Give a decider a ten-second brief of finished work, read from the work itself.",
    whenShort:
      "PR summary, review brief, decision summary, blast radius, merge decision",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "hold/grasp",
        why: "the reader must understand deeply, not just decide",
      },
      {
        id: "moves/judge",
        why: "the reader wants a committed verdict on soundness",
      },
    ],
  },

  // ── hope · Evidence ───────────────────────────────────────────────────────
  {
    id: "moves/freeze",
    slug: "freeze",
    plugin: "hope",
    signature: "system -> facts",
    claudeInvoke: "/hope:freeze",
    fileCopyInvoke: "freeze",
    routedBy: ["compose"],
    summary:
      "Freeze outside state that keeps moving into one snapshot of observed facts.",
    whenShort:
      "live logs, database, queue, third-party API, stale state, moving repo tree",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "moves/clarify", why: "the slice of outside state reads two ways" },
      {
        id: "moves/draft",
        why: "separate observed facts from gaps and conclusions",
      },
      {
        id: "moves/judge",
        why: "verify no value in the snapshot was invented",
      },
    ],
  },
  {
    id: "moves/judge",
    slug: "judge",
    plugin: "hope",
    signature: "claim -> verdict",
    claudeInvoke: "/hope:judge",
    fileCopyInvoke: "judge",
    routedBy: [
      "shape",
      "consult",
      "draft",
      "reframe",
      "interrogate",
      "target",
      "freeze",
      "brief",
    ],
    summary: "Inspect the real artifact and commit to one cited verdict.",
    whenShort:
      "evaluate claim, verdict, audit, fact-check, no it-depends, run real code",
    hasDemo: true,
    shown: true,
    pairs: [
      { id: "moves/draft", why: "nothing exists yet to examine" },
      { id: "moves/explain", why: "you want understanding, not a ruling" },
      {
        id: "moves/interrogate",
        why: "you committed to it and want decisions pressed",
      },
    ],
  },

  // ── hold · Comprehension ──────────────────────────────────────────────────
  {
    id: "hold/learn",
    slug: "learn",
    plugin: "hold",
    signature: "topic -> walkthrough | toy | deck",
    claudeInvoke: "/hold:learn",
    fileCopyInvoke: "learn",
    routedBy: ["structure/say"],
    summary: "Pick walkthrough, toy or deck from what you lack.",
    whenShort:
      "understand deeply, own the output, pick walkthrough or toy or deck",
    hasDemo: false,
    shown: true,
    pairs: [
      { id: "hold/grasp", why: "deep understanding checked by a quiz" },
      { id: "hold/toy", why: "hands-on intuition for how something behaves" },
      { id: "hold/land", why: "one memorable takeaway for an audience" },
      { id: "moves/explain", why: "one short view in chat is enough" },
    ],
  },
  {
    id: "hold/grasp",
    slug: "grasp",
    plugin: "hold",
    signature: "topic -> walkthrough",
    claudeInvoke: "/hold:grasp",
    fileCopyInvoke: "grasp",
    routedBy: ["hold/learn", "hold/toy", "hold/land", "moves/brief"],
    summary: "Walk through it in order, then quiz you.",
    whenShort:
      "study PR, learn paper, quiz myself, deep comprehension, literate guide",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "hold/toy", why: "you lack how it behaves, not what it is" },
      { id: "hold/land", why: "the reader is an audience keeping one idea" },
      { id: "moves/explain", why: "a single plain view in chat suffices" },
    ],
  },
  {
    id: "hold/toy",
    slug: "toy",
    plugin: "hold",
    signature: "topic -> toy",
    claudeInvoke: "/hold:toy",
    fileCopyInvoke: "toy",
    routedBy: ["hold/learn", "hold/grasp", "hold/land"],
    summary: "Build a page you can play with, for one behavior.",
    whenShort:
      "interactive simulator, stepper, sliders, intuition, predict before pressing",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "hold/grasp", why: "you lack what it is, not how it behaves" },
      { id: "hold/learn", why: "unsure which comprehension skill fits" },
    ],
  },
  {
    id: "hold/land",
    slug: "land",
    plugin: "hold",
    signature: "topic -> deck",
    claudeInvoke: "/hold:land",
    fileCopyInvoke: "land",
    routedBy: ["hold/learn", "hold/grasp"],
    summary: "Build a slide deck: one idea, one step per slide.",
    whenShort:
      "presentation, deck, teach team, one takeaway, visual slides, audience",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "hold/grasp",
        why: "the audience is just you and you want depth plus a quiz",
      },
      { id: "hold/toy", why: "the gap is how a dynamic behaves" },
      { id: "moves/explain", why: "one diagram in chat makes the point" },
    ],
  },

  // ── hunch · Agents ──────────────────────────────────────────────────
  {
    id: "hunch/fly",
    slug: "fly",
    plugin: "hunch",
    signature: "work order -> work",
    claudeInvoke: "/hunch:fly",
    fileCopyInvoke: "fly",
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
    fileCopyInvoke: "pin",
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
    fileCopyInvoke: "smooth",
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
    fileCopyInvoke: "raise",
    routedBy: ["hunch/smooth", "hunch/ablate"],
    summary:
      "Put a correction that keeps coming back in code, a check or a skill before CLAUDE.md.",
    whenShort:
      "new CLAUDE.md rule, AGENTS.md rule, repeated review comment, agent repeats a mistake",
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
    fileCopyInvoke: "ablate",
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
    fileCopyInvoke: "rival",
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
    fileCopyInvoke: "statechart",
    routedBy: [],
    runtimeNote: "Needs bun (runs everystate via bunx).",
    summary: "Model a flow as states, check its rules, chart the bugs found.",
    whenShort:
      "state machine, protocol, retry loop, race condition, TLA+, formal verification",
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

  // ── sound · Code taste (optional · code-specific) ─────────────────────────
  {
    id: "sound/setup",
    slug: "setup",
    plugin: "sound",
    signature: "repo -> rule",
    claudeInvoke: "/sound:setup",
    fileCopyInvoke: "setup",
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
    fileCopyInvoke: "prime",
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
    fileCopyInvoke: "review",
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
    fileCopyInvoke: "find",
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
    fileCopyInvoke: "stack",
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
  // ── structure · Communication (optional) ──────────────────────────────────
  {
    id: "structure/say",
    slug: "say",
    plugin: "structure",
    signature: "seed -> sentences",
    claudeInvoke: "/structure:say",
    fileCopyInvoke: "say",
    routedBy: [],
    summary:
      "Find the point of your notes or draft and hand back full sentences a listener follows.",
    whenShort:
      "notes, a draft, words said, a listener reaction, a listener must understand or act",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "hold/learn",
        why: "they do not understand what they are saying and want to",
      },
    ],
  },
  {
    id: "structure/sketch",
    slug: "sketch",
    plugin: "structure",
    signature: "seed -> sketch",
    claudeInvoke: "/structure:sketch",
    fileCopyInvoke: "sketch",
    routedBy: [],
    summary: "Draw one sketch that shows how parts sit, differ, move or count.",
    whenShort: "how parts sit, differ, move or count",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
  // ── craft · Film, 3D, music, motion (optional) ────────────────────────────
  {
    id: "craft/make",
    slug: "make",
    plugin: "craft",
    signature: "seed -> piece",
    claudeInvoke: "/craft:make",
    fileCopyInvoke: "make",
    routedBy: [],
    summary: "Plan and run the media skills a piece needs.",
    whenShort:
      "film, 3D, music or motion piece, typed /craft:make with a brief",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
  {
    id: "craft/split-reference",
    slug: "split-reference",
    plugin: "craft",
    signature: "references -> roles",
    claudeInvoke: "/craft:split-reference",
    fileCopyInvoke: "split-reference",
    routedBy: ["craft/vary-slots", "make"],
    summary: "Split each reference into the roles it supplies.",
    whenShort: "references, examples, a style to reuse",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/lock-anchor",
        why: "the reference is an output of this piece that the others must match",
      },
      {
        id: "craft/vary-slots",
        why: "the style is reused across a series of pieces",
      },
    ],
  },
  {
    id: "craft/vary-slots",
    slug: "vary-slots",
    plugin: "craft",
    signature: "style -> house + slots",
    claudeInvoke: "/craft:vary-slots",
    fileCopyInvoke: "vary-slots",
    routedBy: ["craft/split-reference", "make"],
    summary:
      "Fix a style's house values; fill its slots fresh in each piece of a series.",
    whenShort: "one style reused across reels, episodes, posts or tracks",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/split-reference",
        why: "one piece takes roles from references, and no series reuses them",
      },
    ],
  },
  {
    id: "craft/beat-budget",
    slug: "beat-budget",
    plugin: "craft",
    signature: "length -> beats",
    claudeInvoke: "/craft:beat-budget",
    fileCopyInvoke: "beat-budget",
    routedBy: ["craft/cause-each-cut", "craft/name-moves", "make"],
    summary: "Plan a piece's run of events against its length.",
    whenShort: "ordering events over time, film, song, reel, talk, demo",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/cause-each-cut",
        why: "the question is one join, not the whole run",
      },
      {
        id: "craft/name-moves",
        why: "the question is what each step changes, not when it falls",
      },
    ],
  },
  {
    id: "craft/name-moves",
    slug: "name-moves",
    plugin: "craft",
    signature: "beats -> techniques",
    claudeInvoke: "/craft:name-moves",
    fileCopyInvoke: "name-moves",
    routedBy: ["craft/beat-budget", "make"],
    summary:
      "Name each technique (camera move, cut, section change) and build every beat from them.",
    whenShort:
      "directing a camera, an edit, an arrangement, a sequence felt change by change",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/beat-budget",
        why: "the question is when events fall, not what each changes",
      },
    ],
  },
  {
    id: "craft/lock-anchor",
    slug: "lock-anchor",
    plugin: "craft",
    signature: "parts -> anchor",
    claudeInvoke: "/craft:lock-anchor",
    fileCopyInvoke: "lock-anchor",
    routedBy: ["craft/split-reference", "make"],
    summary:
      "Fix the one part that constrains the rest; make every other part from it.",
    whenShort:
      "shots of one scene, sections of one song, views of one model, states of one screen",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/code-owns-exact",
    slug: "code-owns-exact",
    plugin: "craft",
    signature: "parts -> code + generator",
    claudeInvoke: "/craft:code-owns-exact",
    fileCopyInvoke: "code-owns-exact",
    routedBy: ["make"],
    summary: "Code makes the exact parts; a generative model makes the look.",
    whenShort:
      "generative model and code share a job, exact text, numbers, sizes, timing, positions",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/ban-fakes",
    slug: "ban-fakes",
    plugin: "craft",
    signature: "quality -> causes",
    claudeInvoke: "/craft:ban-fakes",
    fileCopyInvoke: "ban-fakes",
    routedBy: ["craft/build-from-causes", "make"],
    summary:
      "Ban the cheap stand-ins for a quality (a grade for light, a reverb for space) and build its cause.",
    whenShort:
      "light, detail, weight, space, energy, a lazy imitation that reads as done",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/build-from-causes",
        why: "one condition to build from its sources",
      },
      {
        id: "craft/detail-where-seen",
        why: "the part is below what the viewer or listener can resolve",
      },
    ],
  },
  {
    id: "craft/one-clock",
    slug: "one-clock",
    plugin: "craft",
    signature: "time -> parts",
    claudeInvoke: "/craft:one-clock",
    fileCopyInvoke: "one-clock",
    routedBy: ["make"],
    summary:
      "Make picture, sound and motion functions of one time value, so every render repeats exactly.",
    whenShort: "parts stay in step over time, render must repeat exactly",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/cause-each-cut",
    slug: "cause-each-cut",
    plugin: "craft",
    signature: "parts -> joins",
    claudeInvoke: "/craft:cause-each-cut",
    fileCopyInvoke: "cause-each-cut",
    routedBy: ["craft/beat-budget", "make"],
    summary: "Give each join between two parts a stated reason.",
    whenShort: "placing a cut, transition, section change or join",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "craft/beat-budget", why: "the run of events is not laid out yet" },
    ],
  },
  {
    id: "craft/build-from-causes",
    slug: "build-from-causes",
    plugin: "craft",
    signature: "condition -> sources",
    claudeInvoke: "/craft:build-from-causes",
    fileCopyInvoke: "build-from-causes",
    routedBy: ["craft/ban-fakes", "make"],
    summary:
      "Build a look from the real sources that cause it, not a filter over it.",
    whenShort:
      "night, distance, age, weather, a room's sound, a mood a filter could fake",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/ban-fakes",
        why: "several qualities, each with a cheap imitation",
      },
    ],
  },
  {
    id: "craft/detail-where-seen",
    slug: "detail-where-seen",
    plugin: "craft",
    signature: "parts -> detail",
    claudeInvoke: "/craft:detail-where-seen",
    fileCopyInvoke: "detail-where-seen",
    routedBy: ["craft/ban-fakes", "make"],
    summary: "Size detail by how closely it is seen.",
    whenShort: "how much detail, resolution or effort to spend on a part",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/own-band",
    slug: "own-band",
    plugin: "craft",
    signature: "parts -> bands",
    claudeInvoke: "/craft:own-band",
    fileCopyInvoke: "own-band",
    routedBy: ["make"],
    summary:
      "Give each layer sharing a space its own range (pitch, depth, brightness); lesser layers yield to the dominant one.",
    whenShort:
      "layers blur together, sounds in one mix, planes in one frame, elements in one view",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/preview-ladder",
    slug: "preview-ladder",
    plugin: "craft",
    signature: "piece -> previews",
    claudeInvoke: "/craft:preview-ladder",
    fileCopyInvoke: "preview-ladder",
    routedBy: ["craft/measure-delivered", "make"],
    summary:
      "Climb from cheap previews to the full render, with approval at each rung.",
    whenShort: "slow or costly render, bounce or build, look not yet approved",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/measure-delivered",
        why: "the file is exported for delivery",
      },
    ],
  },
  {
    id: "craft/inspect-off-default",
    slug: "inspect-off-default",
    plugin: "craft",
    signature: "piece -> findings",
    claudeInvoke: "/craft:inspect-off-default",
    fileCopyInvoke: "inspect-off-default",
    routedBy: [
      "craft/critique-rounds",
      "craft/find-causes",
      "craft/measure-delivered",
      "make",
    ],
    summary:
      "Check a piece in the views the default skips, where defects hide.",
    whenShort:
      "checking picture, sound, model or screen before calling it right",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/critique-rounds",
        why: "the work needs several passes of fixes, not one check",
      },
      {
        id: "craft/find-causes",
        why: "the owner named a feeling, not a defect",
      },
    ],
  },
  {
    id: "craft/critique-rounds",
    slug: "critique-rounds",
    plugin: "craft",
    signature: "findings -> fixes",
    claudeInvoke: "/craft:critique-rounds",
    fileCopyInvoke: "critique-rounds",
    routedBy: ["craft/inspect-off-default", "make"],
    summary: "Fix the worst defects each round until the piece holds.",
    whenShort: "refining a made thing over several passes",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/inspect-off-default",
        why: "one check, with no rounds to run",
      },
    ],
  },
  {
    id: "craft/find-causes",
    slug: "find-causes",
    plugin: "craft",
    signature: "feeling -> causes",
    claudeInvoke: "/craft:find-causes",
    fileCopyInvoke: "find-causes",
    routedBy: ["craft/inspect-off-default", "make"],
    summary: 'Turn a vague reaction ("floaty", "muddy") into ranked causes.',
    whenShort: "owner says floaty, muddy, looks fake, off",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/inspect-off-default",
        why: "the owner has not reacted; you are checking the work",
      },
    ],
  },
  {
    id: "craft/measure-delivered",
    slug: "measure-delivered",
    plugin: "craft",
    signature: "file -> measures",
    claudeInvoke: "/craft:measure-delivered",
    fileCopyInvoke: "measure-delivered",
    routedBy: ["craft/preview-ladder", "make"],
    summary: "Measure the exported file against the numbers the plan set.",
    whenShort: "video, audio, image or model exported or encoded for delivery",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/preview-ladder",
        why: "the file is a preview whose look is not yet approved",
      },
      {
        id: "craft/inspect-off-default",
        why: "the fault has no planned number to measure",
      },
    ],
  },
  // ── design · Interfaces, motion, systems (optional) ───────────────────────
  {
    id: "design/gate-motion",
    slug: "gate-motion",
    plugin: "design",
    signature: "motion -> verdict",
    claudeInvoke: "/design:gate-motion",
    fileCopyInvoke: "gate-motion",
    routedBy: ["design/step-motion", "design"],
    summary:
      "Decide whether an element should animate at all, and cut motion with no purpose.",
    whenShort: "a transition, keyframe or animation about to be added",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/step-motion",
        why: "an animation exists and misbehaves",
      },
    ],
  },
  {
    id: "design/step-motion",
    slug: "step-motion",
    plugin: "design",
    signature: "motion -> findings",
    claudeInvoke: "/design:step-motion",
    fileCopyInvoke: "step-motion",
    routedBy: [
      "design/gate-motion",
      "design",
      "fix-design",
      "design/picture-goal",
    ],
    summary:
      "Replay an animation frame by frame and name each frame that flashes, jumps or clips.",
    whenShort:
      "motion that flashes, jumps, ghosts, clips, stalls or can be re-triggered mid-run",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/gate-motion",
        why: "the question is whether the motion should exist",
      },
    ],
  },
  {
    id: "design/decide-states",
    slug: "decide-states",
    plugin: "design",
    signature: "screen -> states",
    claudeInvoke: "/design:decide-states",
    fileCopyInvoke: "decide-states",
    routedBy: ["design", "fix-design"],
    summary:
      "List every state a screen can be in: empty, loading, error, long text.",
    whenShort:
      "screen, form, list or data view; empty, loading, error, long text",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "design/judge-at-size",
    slug: "judge-at-size",
    plugin: "design",
    signature: "screen -> findings",
    claudeInvoke: "/design:judge-at-size",
    fileCopyInvoke: "judge-at-size",
    routedBy: ["design", "fix-design"],
    summary:
      "Check icon, contrast and spacing at the size people see them, and list what fails.",
    whenShort: "icon, contrast, color, spacing, hierarchy, scaled assets",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "design/test-sameness",
    slug: "test-sameness",
    plugin: "design",
    signature: "screen -> findings",
    claudeInvoke: "/design:test-sameness",
    fileCopyInvoke: "test-sameness",
    routedBy: ["design", "fix-design"],
    summary:
      "Find the generic parts that would fit any product, so the screen is not a template.",
    whenShort:
      "generic page, could be any product, template look, replaced default look",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "design/picture-goal",
    slug: "picture-goal",
    plugin: "design",
    signature: "screen -> gaps",
    claudeInvoke: "/design:picture-goal",
    fileCopyInvoke: "picture-goal",
    routedBy: ["fix-design"],
    summary:
      "Picture a screen at its best beside today's, and trace each difference to its cause.",
    whenShort:
      "falls short, could be better, target picture, goal mockup, before and after, gap list",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/explore-one-axis",
        why: "several directions could be best",
      },
      {
        id: "design/step-motion",
        why: "the fault is in how something moves",
      },
    ],
  },
  {
    id: "design/cut-until-break",
    slug: "cut-until-break",
    plugin: "design",
    signature: "screen -> parts",
    claudeInvoke: "/design:cut-until-break",
    fileCopyInvoke: "cut-until-break",
    routedBy: ["design", "fix-design"],
    summary: "Remove each part in turn and keep only what the task needs.",
    whenShort:
      "crowded screen, too many elements, busy animation, before adding",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "design/cite-evidence",
    slug: "cite-evidence",
    plugin: "design",
    signature: "screen -> findings",
    claudeInvoke: "/design:cite-evidence",
    fileCopyInvoke: "cite-evidence",
    routedBy: ["design/fix-in-order", "fix-design"],
    summary: "Write each fault with its location, measure and reason.",
    whenShort: "design review, audit, report faults, findings list",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/fix-in-order",
        why: "the findings are written and the screen must be repaired",
      },
    ],
  },
  {
    id: "design/fix-in-order",
    slug: "fix-in-order",
    plugin: "design",
    signature: "findings -> screen",
    claudeInvoke: "/design:fix-in-order",
    fileCopyInvoke: "fix-in-order",
    routedBy: ["design/cite-evidence", "fix-design"],
    summary: "Repair a screen from its findings, one ordered pass at a time.",
    whenShort:
      "many faults, repair a screen, restyle, spacing and color both wrong",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/cite-evidence",
        why: "the faults are not yet written down with evidence",
      },
    ],
  },
  {
    id: "design/explore-one-axis",
    slug: "explore-one-axis",
    plugin: "design",
    signature: "seed -> variants",
    claudeInvoke: "/design:explore-one-axis",
    fileCopyInvoke: "explore-one-axis",
    routedBy: ["design", "design/picture-goal"],
    summary:
      "Change one thing per round (layout, color, type), compare the variants, keep the winner.",
    whenShort: "several directions, mockups, layout options, pick one",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "design/read-host-system",
    slug: "read-host-system",
    plugin: "design",
    signature: "design system -> parts",
    claudeInvoke: "/design:read-host-system",
    fileCopyInvoke: "read-host-system",
    routedBy: ["design/ratchet-count", "design", "fix-design"],
    summary:
      "Read the design system already in use, then make new parts that match it.",
    whenShort:
      "an icon to a family, a component to a library, a value to a token file",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "design/ratchet-count",
    slug: "ratchet-count",
    plugin: "design",
    signature: "findings -> checks",
    claudeInvoke: "/design:ratchet-count",
    fileCopyInvoke: "ratchet-count",
    routedBy: ["fix-design", "hunch/raise"],
    summary:
      "Count one kind of fault and fail any change that raises the count.",
    whenShort:
      "adopting or migrating a design system, hard-coded values or lint suppressions too many to fix at once",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "design/read-host-system",
        why: "no written rule says what counts as a fault",
      },
    ],
  },
  {
    id: "design/design",
    slug: "design",
    plugin: "design",
    signature: "seed -> screen",
    claudeInvoke: "/design",
    fileCopyInvoke: "design",
    routedBy: [],
    summary: "Plan and run the skills a new screen needs.",
    whenShort: "a new screen or component, typed /design with a brief",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
  {
    id: "design/fix-design",
    slug: "fix-design",
    plugin: "design",
    signature: "screen -> fixed screen",
    claudeInvoke: "/fix-design",
    fileCopyInvoke: "fix-design",
    routedBy: [],
    summary: "Find what is wrong with a screen, then fix it.",
    whenShort: "a design that feels wrong, typed /fix-design",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
];

export const MOVES_BY_ID = new Map<string, MoveMeta>(
  MOVES.map((m) => [m.id, m]),
);
export const MOVES_BY_SLUG = new Map<string, MoveMeta>(
  MOVES.map((m) => [m.slug, m]),
);

// Build-time integrity check: every related move link must resolve to a real move.
for (const move of MOVES) {
  for (const rel of move.pairs) {
    if (!MOVES_BY_ID.has(rel.id)) {
      throw new Error(
        `move-registry.ts: ${move.id} references unknown move "${rel.id}"`,
      );
    }
  }
}

export function getMove(id: string): MoveMeta {
  const m = MOVES_BY_ID.get(id);
  if (!m) throw new Error(`move-registry.ts: unknown move "${id}"`);
  return m;
}

/** The job sections, in reading order. Each lists its moves in learning order; the first shown one is where to start, unless `entry` is false: then the section has no move a visitor starts from. */
const SECTION_ORDER: { label: string; moves: string[]; entry?: false }[] = [
  {
    label: "Plan the work",
    moves: [
      "intent",
      "clarify",
      "elicit",
      "shape",
      "draft",
      "consult",
      "deepen",
      "reframe",
      "dissolve",
      "inversion",
      "shift",
      "dig",
      "compose",
    ],
  },
  {
    label: "Check it holds",
    entry: false,
    moves: [
      "judge",
      "interrogate",
      "freeze",
      "widen",
      "anchor",
      "statechart",
      "ablate",
      "rival",
    ],
  },
  {
    label: "Hand off work",
    moves: [
      "pin",
      "readback",
      "target",
      "router",
      "fly",
      "brief",
      "smooth",
      "raise",
    ],
  },
  {
    label: "Understand it",
    moves: ["learn", "explain", "grasp", "toy"],
  },
  {
    label: "Get it across",
    moves: ["say", "sketch", "reduce", "land"],
  },
  {
    label: "Code taste",
    moves: ["setup", "prime", "review", "find", "stack"],
  },
  {
    label: "Make media",
    moves: [
      "make",
      "split-reference",
      "vary-slots",
      "beat-budget",
      "name-moves",
      "lock-anchor",
      "code-owns-exact",
      "ban-fakes",
      "one-clock",
      "cause-each-cut",
      "build-from-causes",
      "detail-where-seen",
      "own-band",
      "preview-ladder",
      "inspect-off-default",
      "critique-rounds",
      "find-causes",
      "measure-delivered",
    ],
  },
  {
    label: "Design screens",
    moves: [
      "design",
      "fix-design",
      "decide-states",
      "explore-one-axis",
      "read-host-system",
      "judge-at-size",
      "cut-until-break",
      "test-sameness",
      "picture-goal",
      "gate-motion",
      "step-motion",
      "cite-evidence",
      "fix-in-order",
      "ratchet-count",
    ],
  },
];

export type Section = {
  label: string;
  /** Moves a visitor would type, in learning order. */
  shown: MoveMeta[];
  /** Moves the agent calls on its own, folded away on the reference views. */
  folded: MoveMeta[];
  /** The move to start with: the first shown one; absent when the section has no entry. */
  door?: MoveMeta;
  /** The shown moves after the door, or all of them when there is none. */
  rest: MoveMeta[];
  /** The shown moves, then the folded ones: each group a list to draw, folded or not. */
  groups: { moves: MoveMeta[]; fold: boolean }[];
};

export const SECTIONS: Section[] = SECTION_ORDER.map(
  ({ label, moves, entry }) => {
    const items = moves.map((slug) => {
      const m = MOVES_BY_SLUG.get(slug);
      if (!m)
        throw new Error(
          `move-registry.ts: section "${label}" names unknown move "${slug}"`,
        );
      return m;
    });
    const shown = items.filter((m) => m.shown);
    const folded = items.filter((m) => !m.shown);
    if (!shown.length)
      throw new Error(`move-registry.ts: section "${label}" shows no move`);
    return {
      label,
      shown,
      folded,
      door: entry === false ? undefined : shown[0],
      rest: entry === false ? shown : shown.slice(1),
      groups: [
        { moves: shown, fold: false },
        { moves: folded, fold: true },
      ].filter((g) => g.moves.length),
    };
  },
);

const sectioned = SECTIONS.flatMap((s) => [...s.shown, ...s.folded]);
if (
  sectioned.length !== MOVES.length ||
  new Set(sectioned).size !== MOVES.length
) {
  throw new Error(
    "move-registry.ts: every move must sit in exactly one section",
  );
}

export const SECTION_OF = new Map<string, string>(
  SECTIONS.flatMap((s) =>
    [...s.shown, ...s.folded].map((m) => [m.slug, s.label] as const),
  ),
);

/** Text a move filter matches against; one definition for the sidebar and the index. */
export const searchText = (m: MoveMeta): string =>
  [
    m.slug,
    SECTION_OF.get(m.slug),
    m.signature,
    m.summary,
    m.whenShort,
    m.claudeInvoke,
  ]
    .join(" ")
    .toLowerCase();

/** The type names of a signature: each side of every arrow, split on " | " and " + ". */
export const signatureTypes = (signature: string): string[] =>
  signature.split(" -> ").flatMap((side) => side.split(/ [|+] /));
