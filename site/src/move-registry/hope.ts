import type { MoveMeta } from "../move-registry";

export const HOPE_MOVES: MoveMeta[] = [
  // ── hope · Start ──────────────────────────────────────────────────────────
  {
    id: "start/intent",
    slug: "intent",
    plugin: "hope",
    signature: "seed -> work order",
    claudeInvoke: "/hope:intent",
    routedBy: ["shape", "deepen", "compose", "regime"],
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
      { id: "moves/regime", why: "how to act isn't obvious yet" },
      { id: "start/shape", why: "what is settled; pick the path next" },
      {
        id: "moves/isolate",
        why: "confirmed ask explains an observed failure",
      },
    ],
  },
  {
    id: "start/shape",
    slug: "shape",
    plugin: "hope",
    signature: "work order -> path",
    claudeInvoke: "/hope:shape",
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
        id: "moves/regime",
        why: "probe or stabilize before shaping a full path",
      },
      {
        id: "moves/isolate",
        why: "choice turns on what caused a failure",
      },
      {
        id: "moves/premortem",
        why: "surface unchecked assumptions before shipping",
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
    routedBy: [],
    summary: "Pick the skills an ask needs, then run each when its turn comes.",
    whenShort:
      "multiple skills, multi-stage ask, chain skills, orchestrate session",
    hasDemo: true,
    shown: false,
    pairs: [
      { id: "moves/clarify", why: "the ask reads two ways before composing" },
      { id: "moves/regime", why: "classify predictability as stage 1" },
      { id: "start/intent", why: "start by sharpening a single rough ask" },
    ],
  },
  {
    id: "moves/hammock",
    slug: "hammock",
    plugin: "hope",
    signature: "ask -> peer-ready artifacts",
    claudeInvoke: "/hope:hammock",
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

  // ── hope · The ask ────────────────────────────────────────────────────────
  {
    id: "moves/clarify",
    slug: "clarify",
    plugin: "hope",
    signature: "seed -> ask",
    claudeInvoke: "/hope:clarify",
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
      {
        id: "moves/goodhart",
        why: "target is a proxy number that can be gamed",
      },
      { id: "moves/regime", why: "cause-effect is complex or chaotic" },
      { id: "moves/target", why: "lock the bar into a mechanical contract" },
    ],
  },
  {
    id: "moves/widen",
    slug: "widen",
    plugin: "hope",
    signature: "cases -> rule",
    claudeInvoke: "/hope:widen",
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
    routedBy: ["target", "compose", "hunch/ablate", "goodhart"],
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
    id: "moves/regime",
    slug: "regime",
    plugin: "hope",
    signature: "situation -> method",
    claudeInvoke: "/hope:regime",
    routedBy: ["compose", "intent", "shape", "deepen"],
    summary:
      "Classify how predictably actions produce results before picking how to work.",
    whenShort:
      "clear, complicated, complex, chaotic, cynefin, recipe vs probe, stabilize",
    hasDemo: false,
    shown: true,
    pairs: [
      { id: "start/intent", why: "the outcome itself is still rough" },
      { id: "start/shape", why: "analyzable problem with open path choices" },
      {
        id: "moves/deepen",
        why: "raise the analytical bar once predictable",
      },
    ],
  },
  {
    id: "moves/premortem",
    slug: "premortem",
    plugin: "hope",
    signature: "path -> checks",
    claudeInvoke: "/hope:premortem",
    routedBy: ["shape"],
    summary:
      "Assume a chosen plan failed quietly after shipping, then surface each unchecked assumption and its pre-ship check.",
    whenShort:
      "pre-mortem, hidden assumptions, irreversible plan, silent failure, pre-ship check",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "moves/interrogate",
        why: "no concrete plan yet, or defend choices interactively",
      },
      {
        id: "moves/inversion",
        why: "a goal keeps failing head-on and needs negated rules",
      },
      { id: "moves/isolate", why: "a live failure already happened" },
    ],
  },
  {
    id: "moves/inversion",
    slug: "inversion",
    plugin: "hope",
    signature: "work order -> constraints",
    claudeInvoke: "/hope:inversion",
    routedBy: ["shape", "premortem"],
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
    routedBy: ["intent", "clarify", "consult", "judge", "premortem"],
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
    routedBy: ["shape", "isolate"],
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
    routedBy: ["fly"],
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
    id: "moves/fly",
    slug: "fly",
    plugin: "hope",
    signature: "work order -> work",
    claudeInvoke: "/hope:fly",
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
        why: "starts, checks and fixes the parts",
      },
      { id: "moves/brief", why: "brief the merged result for a decider" },
    ],
  },
  {
    id: "moves/target",
    slug: "target",
    plugin: "hope",
    signature: "work order -> checks",
    claudeInvoke: "/hope:target",
    routedBy: ["router"],
    summary: "Define how unwatched work is judged before it runs.",
    whenShort:
      "unsupervised run, overnight loop, autonomous agent, reward hacking, pass criteria",
    hasDemo: true,
    shown: false,
    pairs: [
      {
        id: "moves/goodhart",
        why: "pair a proxy metric with a veto counter-metric",
      },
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
    routedBy: ["fly"],
    summary:
      "Give a decider a ten-second brief of finished work, read from the work itself.",
    whenShort:
      "PR summary, review brief, decision summary, blast radius, merge decision",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "hold/learn",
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
    id: "moves/goodhart",
    slug: "goodhart",
    plugin: "hope",
    signature: "proxy -> guarded pair",
    claudeInvoke: "/hope:goodhart",
    routedBy: ["target", "deepen"],
    summary:
      "Pair a proxy metric with an opposing counter-metric and check how optimizing it breaks the real goal.",
    whenShort:
      "proxy metric, goodhart, counter-metric, reward hacking, gaming, ranking, scoring",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "moves/anchor",
        why: "the rule is fuzzy rather than gameable; anchor first",
      },
      {
        id: "moves/judge",
        why: "rule on a past measurement instead of guarding optimization",
      },
      {
        id: "moves/target",
        why: "embed the guarded pair in an unwatched contract",
      },
    ],
  },
  {
    id: "moves/isolate",
    slug: "isolate",
    plugin: "hope",
    signature: "symptom -> cause",
    claudeInvoke: "/hope:isolate",
    routedBy: ["intent", "shape", "judge", "premortem"],
    summary:
      "Separate true cause from coincidence before declaring why an observed failure or change happened.",
    whenShort:
      "root cause, IS IS-NOT, confounder, correlation, competing explanations, live bug",
    hasDemo: false,
    shown: true,
    pairs: [
      {
        id: "moves/dig",
        why: "you lack a mental model of how the system works",
      },
      {
        id: "moves/premortem",
        why: "nothing failed yet; check pre-ship assumptions",
      },
      {
        id: "moves/judge",
        why: "rule on a causal claim after isolating it",
      },
    ],
  },
  {
    id: "moves/judge",
    slug: "judge",
    plugin: "hope",
    signature: "claim -> verdict",
    claudeInvoke: "/hope:judge",
    routedBy: [
      "shape",
      "consult",
      "draft",
      "reframe",
      "interrogate",
      "target",
      "freeze",
      "brief",
      "goodhart",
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
      {
        id: "moves/isolate",
        why: "isolate cause before ruling X caused Y",
      },
    ],
  },
];
