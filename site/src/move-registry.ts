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
  /** Role group shown in the index and sidebar. */
  group: string;
  /** Ramda-style transformation signature. */
  signature: string;
  /** Invocation in Claude Code and Antigravity. */
  claudeInvoke: string;
  /** Skill name in ~/.agents/skills for skills.sh file-copy agents. */
  fileCopyInvoke: string;
  /** Whether the model may auto-invoke it or only the user may call it. */
  /** Moves whose SKILL.md routes to this move. */
  routedBy: string[];
  /** Optional runtime note (e.g. Claude Code only). */
  runtimeNote?: string;
  /** One-line description for the index and search. */
  summary: string;
  /** Situation keywords for instant filtering. */
  whenShort: string;
  /** True when the page includes an on-demand recorded <Demo>. */
  hasDemo: boolean;
  /** Ramda-style "See also" links. */
  pairs: RelatedMove[];
};

export const PLUGIN_INFO: Record<
  PluginId,
  {
    name: string;
    label: string;
    tagline: string;
    badge?: string;
    partHref?: string;
  }
> = {
  hope: {
    name: "hope",
    label: "Think it through",
    tagline: "Decision loop and thinking moves. Domain-agnostic.",
  },
  hold: {
    name: "hold",
    label: "Understand it",
    tagline: "Comprehension at your own pace. Domain-agnostic.",
    partHref: "parts/hold",
  },
  hunch: {
    name: "hunch",
    label: "Experiments",
    tagline: "Experiments that graduate or die.",
    badge: "experimental",
    partHref: "parts/hunch",
  },
  sound: {
    name: "sound",
    label: "Code",
    tagline: "Optional code-specific taste rules and live tool finder.",
    badge: "optional · code-specific",
    partHref: "parts/sound",
  },
  structure: {
    name: "structure",
    label: "Say it",
    tagline: "Optional: say it so a listener gets it, or sketch it.",
    badge: "optional · communication",
    partHref: "parts/structure",
  },
  craft: {
    name: "craft",
    label: "Make media",
    tagline: "Optional craft moves for film, 3D, music and motion.",
    badge: "optional · film, 3D, music, motion",
    partHref: "parts/craft",
  },
  design: {
    name: "design",
    label: "Design screens",
    tagline: "Optional design moves for interfaces, motion and systems.",
    badge: "optional · interface design",
    partHref: "parts/design",
  },
};

export const PLUGIN_IDS = Object.keys(PLUGIN_INFO) as PluginId[];

export const MOVES: MoveMeta[] = [
  // ── hope · Start ──────────────────────────────────────────────────────────
  {
    id: "start/intent",
    slug: "intent",
    plugin: "hope",
    group: "Start",
    signature: "seed -> work order",
    claudeInvoke: "/hope:intent",
    fileCopyInvoke: "intent",
    routedBy: ["shape", "deepen", "compose", "full"],
    summary:
      "Turn a rough ask into a clear work order before planning or building.",
    whenShort: "rough ask, unspoken goal, ambiguous request, before planning",
    hasDemo: true,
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
    group: "Start",
    signature: "work order -> chosen path",
    claudeInvoke: "/hope:shape",
    fileCopyInvoke: "shape",
    routedBy: ["intent", "compose", "full"],
    summary:
      "Decide the approach once the ask is clear and more than one way remains.",
    whenShort:
      "architecture, technology, design, multiple ways to build, technical path",
    hasDemo: true,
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
    group: "Start",
    signature: "question -> expert changes",
    claudeInvoke: "/hope:consult",
    fileCopyInvoke: "consult",
    routedBy: ["compose", "deepen", "dissolve"],
    summary:
      "Bring how named experts would change the thing in hand, weighed against your taste.",
    whenShort:
      "tradeoff, stuck choice, second opinion, expert perspectives, blind spots",
    hasDemo: true,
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
    group: "Start",
    signature: "multi-part ask -> sequenced skills",
    claudeInvoke: "/hope:compose",
    fileCopyInvoke: "compose",
    routedBy: [],
    summary:
      "Plan the skills an ask needs and invoke each when its condition arrives.",
    whenShort:
      "multiple skills, multi-stage ask, chain moves, orchestrate session",
    hasDemo: true,
    pairs: [
      { id: "moves/clarify", why: "the ask reads two ways before composing" },
      {
        id: "start/full",
        why: "run the fixed intent -> shape -> target pipeline",
      },
      { id: "start/intent", why: "start by sharpening a single rough ask" },
    ],
  },
  {
    id: "start/full",
    slug: "full",
    plugin: "hope",
    group: "Start",
    signature: "seed -> intent -> shape -> target -> execute",
    claudeInvoke: "/hope:full",
    fileCopyInvoke: "full",
    routedBy: [],
    summary:
      "Run the full hope pipeline (intent, shape, target, freeze as needed), then execute.",
    whenShort:
      "end-to-end pipeline, full loop, start to finish, intent shape target",
    hasDemo: false,
    pairs: [
      { id: "start/intent", why: "first hop when the ask is rough" },
      { id: "start/shape", why: "second hop when the path is open" },
      { id: "moves/target", why: "third hop when work will run unwatched" },
      { id: "moves/freeze", why: "side hop when outside state moves" },
      { id: "start/compose", why: "pick a custom mix of skills instead" },
    ],
  },

  // ── hope · The ask ────────────────────────────────────────────────────────
  {
    id: "moves/clarify",
    slug: "clarify",
    plugin: "hope",
    group: "The ask",
    signature: "two readings -> one confirmed ask",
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
    summary:
      "Turn words that admit two readings into one confirmed ask in a single exchange.",
    whenShort:
      "ambiguous wording, two interpretations, double-readable, misunderstand",
    hasDemo: true,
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
    group: "The ask",
    signature: "unspoken knowledge -> confirmed record",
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
      "Draw out taste or constraints you know when you see them but cannot yet state.",
    whenShort:
      "hard to articulate, tacit knowledge, vague preference, taste, reaction",
    hasDemo: true,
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
    group: "The ask",
    signature: "settled fact -> small views until held",
    claudeInvoke: "/hope:explain",
    fileCopyInvoke: "explain",
    routedBy: ["intent", "shape", "elicit", "reframe", "shift", "judge", "dig"],
    summary:
      "Show one settled thing in the fewest small views shaped like the parts themselves.",
    whenShort:
      "don't understand, walkthrough, mental model, how does this work, diagram",
    hasDemo: true,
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
    group: "The bar",
    signature: "clear ask -> expert-level bar",
    claudeInvoke: "/hope:deepen",
    fileCopyInvoke: "deepen",
    routedBy: ["intent", "shape", "compose"],
    summary:
      "Hold an ask to the sources, methods, target, and outside check a top practitioner would set.",
    whenShort:
      "raise quality, higher standard, missing method, outside check, deeper not bigger",
    hasDemo: true,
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
    group: "The bar",
    signature: "real cases -> widest sound rule",
    claudeInvoke: "/hope:widen",
    fileCopyInvoke: "widen",
    routedBy: ["compose", "anchor", "reduce", "dig"],
    summary:
      "Assemble real cases from context, induce the widest rule they demand, and probe for edge breaks.",
    whenShort:
      "generalize bug fix, class of problems, rule too narrow, unseen cases",
    hasDemo: true,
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
    group: "The bar",
    signature: "blank slate -> smallest version + surfaced choices",
    claudeInvoke: "/hope:draft",
    fileCopyInvoke: "draft",
    routedBy: ["shape", "target", "freeze", "judge"],
    summary:
      "Build the smallest complete version to react to, naming every choice made on your behalf.",
    whenShort:
      "cannot specify up front, prototype, strawman, mark up, choices surfaced",
    hasDemo: true,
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
    group: "Rewrite",
    signature: "forced frame -> one shifted premise",
    claudeInvoke: "/hope:reframe",
    fileCopyInvoke: "reframe",
    routedBy: ["intent", "dissolve"],
    summary:
      "Restate a problem off its default framing by changing subject, level, or scope.",
    whenShort:
      "every option loses, ask names a step not outcome, XY problem, stuck framing",
    hasDemo: true,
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
    group: "Rewrite",
    signature: "judgment rule -> mechanical check",
    claudeInvoke: "/hope:anchor",
    fileCopyInvoke: "anchor",
    routedBy: ["target", "compose"],
    summary:
      "Rewrite a subjective rule so any two readers, or a machine, apply it identically.",
    whenShort:
      "subjective rule, vague criterion, clean, reasonable, checkable, falsifiable",
    hasDemo: true,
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
    group: "Rewrite",
    signature: "written text -> shortest full-coverage version",
    claudeInvoke: "/hope:reduce",
    fileCopyInvoke: "reduce",
    routedBy: ["widen"],
    summary:
      "Re-derive existing prose from what it must cover until every remaining cut loses coverage.",
    whenShort:
      "too long, bloated doc, compress, tighten spec, shorten without losing meaning",
    hasDemo: true,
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
    group: "Angles",
    signature: "stalled goal -> negated failure routes",
    claudeInvoke: "/hope:inversion",
    fileCopyInvoke: "inversion",
    routedBy: ["shape"],
    summary:
      "List the fewest actions that guarantee failure, then negate each into one imperative.",
    whenShort:
      "goal keeps failing, pre-mortem, failure modes, constraints, guardrails",
    hasDemo: true,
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
    group: "Angles",
    signature: "circling problem -> distant domain terms",
    claudeInvoke: "/hope:shift",
    fileCopyInvoke: "shift",
    routedBy: ["dig"],
    summary:
      "Restate a stuck problem entirely in a distant field's vocabulary to expose hidden gaps.",
    whenShort:
      "going in circles, trapped in vocabulary, fresh metaphor, analogy, blind spot",
    hasDemo: true,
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
    group: "Angles",
    signature: "committed proposal -> defended or amended decisions",
    claudeInvoke: "/hope:interrogate",
    fileCopyInvoke: "interrogate",
    routedBy: ["intent", "clarify", "consult", "judge"],
    summary:
      "Steelman a committed proposal, then press every undefended decision one at a time.",
    whenShort:
      "pressure-test plan, challenge proposal, defend decisions, red-team design",
    hasDemo: true,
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
    group: "Angles",
    signature: "forced trade-off -> design keeping both sides",
    claudeInvoke: "/hope:dissolve",
    fileCopyInvoke: "dissolve",
    routedBy: ["shape"],
    summary:
      "Separate the two conflicting needs in time, place, or scope so neither side is given up.",
    whenShort:
      "trade-off, dilemma, either-or, compromise, keep both sides, contradiction",
    hasDemo: false,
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
    group: "Angles",
    signature: "opaque problem -> working model + tested claims",
    claudeInvoke: "/hope:dig",
    fileCopyInvoke: "dig",
    routedBy: ["shape"],
    summary:
      "Build the smallest representation that works the real problem, keeping only claims checked against it.",
    whenShort:
      "no source has the answer, answers without why, build notation, experiment, insight",
    hasDemo: false,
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
    group: "Hand off",
    signature: "multi-piece work -> dispatched + verified returns",
    claudeInvoke: "/hope:router",
    fileCopyInvoke: "router",
    routedBy: [],
    summary:
      "Keep deciding in your main thread while subagents execute and every return is verified.",
    whenShort:
      "delegate work, spawn subagents, protect context window, compaction, verify returns",
    hasDemo: true,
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
    group: "Hand off",
    signature: "unwatched run -> verified pass contract",
    claudeInvoke: "/hope:target",
    fileCopyInvoke: "target",
    routedBy: ["full", "router"],
    summary:
      "Define one mechanical observable, guardrails, and cheat checks before work runs unsupervised.",
    whenShort:
      "unsupervised run, overnight loop, autonomous agent, reward hacking, pass criteria",
    hasDemo: true,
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
    group: "Hand off",
    signature: "agent-written text -> fresh-reader-checked text",
    claudeInvoke: "/hope:readback",
    fileCopyInvoke: "readback",
    routedBy: ["intent", "router"],
    summary:
      "Hand text to a fresh reader who never saw the chat and fix every line they misread or guessed.",
    whenShort:
      "handoff prompt, work order, memory note, ambiguity check, fresh eyes",
    hasDemo: false,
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
    group: "Hand off",
    signature: "finished work -> ten-second decision brief",
    claudeInvoke: "/hope:brief",
    fileCopyInvoke: "brief",
    routedBy: [],
    summary:
      "Summarize finished work directly from its artifacts so a decider sees change, size, confidence, and risk fast.",
    whenShort:
      "PR summary, review brief, decision summary, blast radius, merge decision",
    hasDemo: false,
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
    group: "Evidence",
    signature: "live system -> immutable snapshot",
    claudeInvoke: "/hope:freeze",
    fileCopyInvoke: "freeze",
    routedBy: ["full", "compose"],
    summary:
      "Snapshot moving external state read-only into observed facts and explicit open gaps.",
    whenShort:
      "live logs, database, queue, third-party API, stale state, moving repo tree",
    hasDemo: true,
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
    group: "Evidence",
    signature: "claim on existing thing -> one cited verdict",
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
    summary:
      "Inspect the real artifact in place and commit to one verdict backed by one or two deciding facts.",
    whenShort:
      "evaluate claim, verdict, audit, fact-check, no it-depends, run real code",
    hasDemo: true,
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
    group: "Comprehension",
    signature: "learning gap -> routed comprehension format",
    claudeInvoke: "/hold:learn",
    fileCopyInvoke: "learn",
    routedBy: ["structure/say"],
    summary:
      "Identify what kind of understanding is missing and route to grasp, toy, or land.",
    whenShort:
      "understand deeply, own the output, pick walkthrough or toy or deck",
    hasDemo: false,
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
    group: "Comprehension",
    signature: "subject -> literate walkthrough + self-check quiz",
    claudeInvoke: "/hold:grasp",
    fileCopyInvoke: "grasp",
    routedBy: ["hold/learn", "hold/toy", "hold/land", "moves/brief"],
    summary:
      "Build a self-contained HTML walkthrough in conceptual order with an interactive quiz.",
    whenShort:
      "study PR, learn paper, quiz myself, deep comprehension, literate guide",
    hasDemo: false,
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
    group: "Comprehension",
    signature: "behavior -> interactive world you drive",
    claudeInvoke: "/hold:toy",
    fileCopyInvoke: "toy",
    routedBy: ["hold/learn", "hold/grasp", "hold/land"],
    summary:
      "Build a single-behavior interactive page where you predict, step, and scrub internals live.",
    whenShort:
      "interactive simulator, stepper, sliders, intuition, predict before pressing",
    hasDemo: false,
    pairs: [
      { id: "hold/grasp", why: "you lack what it is, not how it behaves" },
      { id: "hold/learn", why: "unsure which comprehension move fits" },
    ],
  },
  {
    id: "hold/land",
    slug: "land",
    plugin: "hold",
    group: "Comprehension",
    signature: "material + audience -> stepped visual deck",
    claudeInvoke: "/hold:land",
    fileCopyInvoke: "land",
    routedBy: ["hold/learn", "hold/grasp"],
    summary:
      "Build a stepped HTML visual deck designed so an audience leaves holding one thing.",
    whenShort:
      "presentation, deck, teach team, one takeaway, visual slides, audience",
    hasDemo: false,
    pairs: [
      {
        id: "hold/grasp",
        why: "the audience is just you and you want depth plus a quiz",
      },
      { id: "hold/toy", why: "the gap is how a dynamic behaves" },
      { id: "moves/explain", why: "one diagram in chat makes the point" },
    ],
  },

  // ── hunch · Experimental ──────────────────────────────────────────────────
  {
    id: "hunch/fly",
    slug: "fly",
    plugin: "hunch",
    group: "Experimental",
    signature: "one thought -> concurrent agents + accounted landing",
    claudeInvoke: "/hunch:fly",
    fileCopyInvoke: "fly",
    routedBy: [],
    summary:
      "Split one destination across concurrent agents and land only after you inspect every detail merged.",
    whenShort:
      "parallel agents, worktrees, swarm, concurrent work, multi-agent flight",
    hasDemo: false,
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
    group: "Experimental",
    signature: "session card facts -> verbatim subagent prompt block",
    claudeInvoke: "/hunch:pin",
    fileCopyInvoke: "pin",
    routedBy: [],
    summary:
      "Copy only the settled session facts a task depends on, word for word, into another agent's prompt.",
    whenShort: "subagent context, settled facts, prompt handoff, prevent drift",
    hasDemo: false,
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
    group: "Experimental",
    signature: "agent friction logs -> one fix on smooth/<date>",
    claudeInvoke: "/hunch:smooth",
    fileCopyInvoke: "smooth",
    routedBy: [],
    runtimeNote:
      "Claude Code only (reads transcripts, reverts, and review comments).",
    summary:
      "Count what slowed agents down over the last day, week, or month and leave one fix on a branch.",
    whenShort:
      "nightly job, recurring friction, workflow bottleneck, transcripts",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "hunch/statechart",
    slug: "statechart",
    plugin: "hunch",
    group: "Experimental",
    signature: "stateful flow -> TLA+ check + reader-worded chart",
    claudeInvoke: "/hunch:statechart",
    fileCopyInvoke: "statechart",
    routedBy: [],
    runtimeNote: "Needs bun (runs everystate via bunx).",
    summary:
      "Model a stateful flow in TLA+, check invariants across every event order, and chart bug paths in plain words.",
    whenShort:
      "state machine, protocol, retry loop, race condition, TLA+, formal verification",
    hasDemo: false,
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
    group: "Code taste",
    signature: "repo stack -> evidence-cited .claude/sound/ rules",
    claudeInvoke: "/sound:setup",
    fileCopyInvoke: "setup",
    routedBy: [],
    summary:
      "Probe any codebase's stack, propose only rules with verified code surfaces, and install confirmed rules, lint checks, and hooks.",
    whenShort:
      "install code taste, repo rules, linter setup, oxlint, eslint, pre-commit gates",
    hasDemo: false,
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
    group: "Code taste",
    signature: "coding task -> relevant .claude/sound/ rules loaded",
    claudeInvoke: "/sound:prime",
    fileCopyInvoke: "prime",
    routedBy: [],
    summary:
      "Browse .claude/sound/ before writing or editing code and load every rule governing the surfaces you touch.",
    whenShort:
      "before coding, load taste rules, coding standards, architecture rules",
    hasDemo: false,
    pairs: [
      { id: "sound/setup", why: "no .claude/sound/ directory exists yet" },
      { id: "sound/review", why: "audit the resulting diff against the rules" },
    ],
  },
  {
    id: "sound/review",
    slug: "review",
    plugin: "sound",
    group: "Code taste",
    signature: "diff, range, or sweep -> rule-grounded verdicts",
    claudeInvoke: "/sound:review",
    fileCopyInvoke: "review",
    routedBy: [],
    summary:
      "Check a staged diff, commit range, or test/comment sweep against installed .claude/sound/ rules and lint hits.",
    whenShort:
      "code review, pre-commit, staged diff, prune tests, audit comments, complexity",
    hasDemo: false,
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
    group: "Code taste",
    signature: "one need -> up to 3 live-verified tools",
    claudeInvoke: "/sound:find",
    fileCopyInvoke: "find",
    routedBy: ["sound/stack", "hunch/statechart"],
    summary:
      "Search live registries and score candidates on text-runnability, read-back, license, tests, and provenance.",
    whenShort:
      "pick library, choose CLI, find MCP server, compare packages, tool search",
    hasDemo: false,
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
    group: "Code taste",
    signature: "manual repo steps -> verified ## Tools in CLAUDE.md",
    claudeInvoke: "/sound:stack",
    fileCopyInvoke: "stack",
    routedBy: [],
    summary:
      "List manual steps in a project, run sound:find in parallel, and write verified tool picks into CLAUDE.md.",
    whenShort:
      "automate manual steps, repo tooling audit, CLAUDE.md tools section",
    hasDemo: false,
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
    group: "Communication",
    signature: "notes or a take -> full sentences that land",
    claudeInvoke: "/structure:say",
    fileCopyInvoke: "say",
    routedBy: [],
    summary:
      "Find the point and shape of what the user will say or send, split what happened from their story, and hand back full sentences that land.",
    whenShort:
      "notes, a draft, words said, a listener reaction, a listener must understand or act",
    hasDemo: false,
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
    group: "Communication",
    signature: "point about parts -> one sketch in a Pad, or a sentence",
    claudeInvoke: "/structure:sketch",
    fileCopyInvoke: "sketch",
    routedBy: [],
    summary:
      "Draw one hand-placed sketch in a Pad that lands a point faster than text.",
    whenShort: "how parts sit, differ, move or count",
    hasDemo: false,
    pairs: [],
  },
  // ── craft · Film, 3D, music, motion (optional) ────────────────────────────
  {
    id: "craft/make",
    slug: "make",
    plugin: "craft",
    group: "Brief",
    signature: "brief -> the piece, each move run at its stage",
    claudeInvoke: "/craft:make",
    fileCopyInvoke: "make",
    routedBy: [],
    summary:
      "Plan and run the craft moves a film, 3D, music or motion piece needs.",
    whenShort:
      "film, 3D, music or motion piece, typed /craft:make with a brief",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "craft/split-reference",
    slug: "split-reference",
    plugin: "craft",
    group: "Brief",
    signature: "references -> role inventory, spec from the brief",
    claudeInvoke: "/craft:split-reference",
    fileCopyInvoke: "split-reference",
    routedBy: [],
    summary:
      "Split each reference into the roles it supplies and derive this piece from the brief, never copy it.",
    whenShort: "references, examples, a style to reuse",
    hasDemo: false,
    pairs: [
      {
        id: "craft/lock-anchor",
        why: "the reference is an output of this piece that the others must match",
      },
    ],
  },
  {
    id: "craft/beat-budget",
    slug: "beat-budget",
    plugin: "craft",
    group: "Brief",
    signature: "length -> timed beat list, hook first",
    claudeInvoke: "/craft:beat-budget",
    fileCopyInvoke: "beat-budget",
    routedBy: ["craft/cause-each-cut", "craft/name-moves"],
    summary:
      "Plan a piece's run of events against its length before making it, with the hook first, holds, one marked moment and a moving end.",
    whenShort: "ordering events over time, film, song, reel, talk, demo",
    hasDemo: false,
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
    group: "Brief",
    signature: "sequence -> named move set, each step names one",
    claudeInvoke: "/craft:name-moves",
    fileCopyInvoke: "name-moves",
    routedBy: ["craft/beat-budget"],
    summary:
      "Keep a named set of moves, each with what it changes and when, and build every shot, cut or section from them.",
    whenShort:
      "directing a camera, an edit, an arrangement, a sequence felt change by change",
    hasDemo: false,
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
    group: "Anchor",
    signature: "outputs that must agree -> one anchor, rest derived",
    claudeInvoke: "/craft:lock-anchor",
    fileCopyInvoke: "lock-anchor",
    routedBy: ["craft/split-reference"],
    summary:
      "Fix the one output that constrains the rest, then derive every other output from it.",
    whenShort:
      "shots of one scene, sections of one song, views of one model, states of one screen",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "craft/code-owns-exact",
    slug: "code-owns-exact",
    plugin: "craft",
    group: "Anchor",
    signature: "job with exact parts -> code makes exact, model makes look",
    claudeInvoke: "/craft:code-owns-exact",
    fileCopyInvoke: "code-owns-exact",
    routedBy: [],
    summary:
      "Let code make the exact parts of a job and a generative model make the look.",
    whenShort:
      "generative model and code share a job, exact text, numbers, sizes, timing, positions",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "craft/ban-fakes",
    slug: "ban-fakes",
    plugin: "craft",
    group: "Anchor",
    signature:
      "quality with a cheap imitation -> stand-ins banned, cause built",
    claudeInvoke: "/craft:ban-fakes",
    fileCopyInvoke: "ban-fakes",
    routedBy: ["craft/build-from-causes"],
    summary:
      "List the cheap stand-ins for a quality this work needs, ban them, and build the quality from its cause.",
    whenShort:
      "light, detail, weight, space, energy, a lazy imitation that reads as done",
    hasDemo: false,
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
    group: "Build",
    signature: "time value t -> same output every run",
    claudeInvoke: "/craft:one-clock",
    fileCopyInvoke: "one-clock",
    routedBy: [],
    summary:
      "Derive picture, sound and motion from one time value, so the same time always gives the same result.",
    whenShort: "parts stay in step over time, render must repeat exactly",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "craft/cause-each-cut",
    slug: "cause-each-cut",
    plugin: "craft",
    group: "Build",
    signature: "two parts -> join with a reason, motion carried",
    claudeInvoke: "/craft:cause-each-cut",
    fileCopyInvoke: "cause-each-cut",
    routedBy: ["craft/beat-budget"],
    summary:
      "Give each join between two parts a stated reason and carry motion across it.",
    whenShort: "placing a cut, transition, section change or join",
    hasDemo: false,
    pairs: [
      { id: "craft/beat-budget", why: "the run of events is not laid out yet" },
    ],
  },
  {
    id: "craft/build-from-causes",
    slug: "build-from-causes",
    plugin: "craft",
    group: "Build",
    signature: "condition -> built from its causes, no filter",
    claudeInvoke: "/craft:build-from-causes",
    fileCopyInvoke: "build-from-causes",
    routedBy: ["craft/ban-fakes"],
    summary:
      "Build a look or feel from the sources that cause it in the world, never from a filter laid over the result.",
    whenShort:
      "night, distance, age, weather, a room's sound, a mood a filter could fake",
    hasDemo: false,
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
    group: "Build",
    signature: "part at closest approach -> detail sized to it",
    claudeInvoke: "/craft:detail-where-seen",
    fileCopyInvoke: "detail-where-seen",
    routedBy: ["craft/ban-fakes"],
    summary:
      "Size detail by how much of it the viewer or listener gets at the closest approach, and fade it as that shrinks.",
    whenShort: "how much detail, resolution or effort to spend on a part",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "craft/own-band",
    slug: "own-band",
    plugin: "craft",
    group: "Build",
    signature: "layers sharing a space -> own bands, lesser layers yield",
    claudeInvoke: "/craft:own-band",
    fileCopyInvoke: "own-band",
    routedBy: [],
    summary:
      "Give each layer that shares a space its own band, and make the lesser layers yield to the dominant one.",
    whenShort:
      "layers blur together, sounds in one mix, planes in one frame, elements in one view",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "craft/preview-ladder",
    slug: "preview-ladder",
    plugin: "craft",
    group: "Preview",
    signature: "slow unapproved render -> approved previews, then full render",
    claudeInvoke: "/craft:preview-ladder",
    fileCopyInvoke: "preview-ladder",
    routedBy: ["craft/measure-delivered"],
    summary:
      "Climb from cheap previews to the full render, getting approval at each step.",
    whenShort: "slow or costly render, bounce or build, look not yet approved",
    hasDemo: false,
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
    group: "Preview",
    signature: "made thing -> defect list, each with its view",
    claudeInvoke: "/craft:inspect-off-default",
    fileCopyInvoke: "inspect-off-default",
    routedBy: [
      "craft/critique-rounds",
      "craft/find-causes",
      "craft/measure-delivered",
    ],
    summary:
      "Check a made thing where defects hide — in motion, mid-change, at the extremes, each layer alone, with the forgiving effects off.",
    whenShort:
      "checking picture, sound, model or screen before calling it right",
    hasDemo: false,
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
    group: "Preview",
    signature: "made thing -> rounds of worst three fixes, until none block",
    claudeInvoke: "/craft:critique-rounds",
    fileCopyInvoke: "critique-rounds",
    routedBy: ["craft/inspect-off-default"],
    summary:
      "Refine in rounds that each fix the worst few problems, and stop when a full round finds nothing blocking.",
    whenShort: "refining a made thing over several passes",
    hasDemo: false,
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
    group: "Preview",
    signature: "feeling word -> ranked causes, one testable fix",
    claudeInvoke: "/craft:find-causes",
    fileCopyInvoke: "find-causes",
    routedBy: ["craft/inspect-off-default"],
    summary:
      "Turn a vague reaction to made work into ranked candidate causes and one testable fix.",
    whenShort: "owner says floaty, muddy, looks fake, off",
    hasDemo: false,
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
    group: "Deliver",
    signature: "exported file -> measured values beside planned numbers",
    claudeInvoke: "/craft:measure-delivered",
    fileCopyInvoke: "measure-delivered",
    routedBy: ["craft/preview-ladder"],
    summary:
      "Measure the file that ships against the plan's numbers, never trusting that the export ran.",
    whenShort: "video, audio, image or model exported or encoded for delivery",
    hasDemo: false,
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
    group: "Motion",
    signature:
      "interactions to animate -> per interaction: none, or one purpose sentence",
    claudeInvoke: "/design:gate-motion",
    fileCopyInvoke: "gate-motion",
    routedBy: ["design/step-motion"],
    summary:
      "Decide whether an element animates at all, from how often it fires and what the motion is for.",
    whenShort: "a transition, keyframe or animation about to be added",
    hasDemo: false,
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
    group: "Motion",
    signature:
      "animation that misbehaves -> first broken frame named, cause, fix, replay",
    claudeInvoke: "/design:step-motion",
    fileCopyInvoke: "step-motion",
    routedBy: ["design/gate-motion"],
    summary:
      "Replay an animation frame by frame, interrupt it midway, and name the first broken frame.",
    whenShort:
      "motion that flashes, jumps, ghosts, clips, stalls or can be re-triggered mid-run",
    hasDemo: false,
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
    group: "Judge",
    signature:
      "screen -> state list with verdicts, each state rendered on worst-case data",
    claudeInvoke: "/design:decide-states",
    fileCopyInvoke: "decide-states",
    routedBy: [],
    summary:
      "Decide every state a screen can be in before styling it, and see each one with worst-case data.",
    whenShort:
      "screen, form, list or data view; empty, loading, error, long text",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/judge-at-size",
    slug: "judge-at-size",
    plugin: "design",
    group: "Judge",
    signature: "output -> measured values at use size, verdict per value",
    claudeInvoke: "/design:judge-at-size",
    fileCopyInvoke: "judge-at-size",
    routedBy: [],
    summary:
      "Judge an output on the render people see, at the size they see it, never on its source.",
    whenShort: "icon, contrast, color, spacing, hierarchy, scaled assets",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/test-sameness",
    slug: "test-sameness",
    plugin: "design",
    group: "Judge",
    signature:
      "rendered screen -> parts marked product-specific or generic, replacements from facts",
    claudeInvoke: "/design:test-sameness",
    fileCopyInvoke: "test-sameness",
    routedBy: [],
    summary:
      "Test whether an interface could belong to any product, by swapping its identity and by reducing it to its outline.",
    whenShort:
      "generic page, could be any product, template look, replaced default look",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/cut-until-break",
    slug: "cut-until-break",
    plugin: "design",
    group: "Judge",
    signature:
      "screen or motion, tasks -> items cut or kept, each kept item tied to a task",
    claudeInvoke: "/design:cut-until-break",
    fileCopyInvoke: "cut-until-break",
    routedBy: [],
    summary:
      "Remove each element or moving part in turn and keep it only if a task breaks without it.",
    whenShort:
      "crowded screen, too many elements, busy animation, before adding",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/cite-evidence",
    slug: "cite-evidence",
    plugin: "design",
    group: "Judge",
    signature:
      "interface under review -> findings with location, measured value, reason, grade",
    claudeInvoke: "/design:cite-evidence",
    fileCopyInvoke: "cite-evidence",
    routedBy: ["design/fix-in-order"],
    summary:
      "Write each design review finding with where it is, the measured value and the reason, and drop any that rest on taste alone.",
    whenShort: "design review, audit, report faults, findings list",
    hasDemo: false,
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
    group: "Repair",
    signature:
      "screen with several fault kinds -> ordered passes, each re-measured",
    claudeInvoke: "/design:fix-in-order",
    fileCopyInvoke: "fix-in-order",
    routedBy: ["design/cite-evidence"],
    summary:
      "Repair a screen in passes ordered so that each pass does not undo the next.",
    whenShort:
      "many faults, repair a screen, restyle, spacing and color both wrong",
    hasDemo: false,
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
    group: "Explore",
    signature:
      "design question -> variants on one axis, winner and worst picked",
    claudeInvoke: "/design:explore-one-axis",
    fileCopyInvoke: "explore-one-axis",
    routedBy: [],
    summary:
      "Vary one named axis per round, make each variant apart, and pick winner and worst by pairs.",
    whenShort: "several directions, mockups, layout options, pick one",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/read-host-system",
    slug: "read-host-system",
    plugin: "design",
    group: "System",
    signature:
      "a set to add to -> sampled values, drift list, role-bound additions",
    claudeInvoke: "/design:read-host-system",
    fileCopyInvoke: "read-host-system",
    routedBy: ["design/ratchet-count"],
    summary:
      "Read the existing system and its history, then bind new work to it by role.",
    whenShort:
      "an icon to a family, a component to a library, a value to a token file",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/ratchet-count",
    slug: "ratchet-count",
    plugin: "design",
    group: "System",
    signature: "a widespread fault -> per-area baseline and a failing check",
    claudeInvoke: "/design:ratchet-count",
    fileCopyInvoke: "ratchet-count",
    routedBy: [],
    summary:
      "Count one kind of fault, freeze the count as a baseline, and fail any change that raises it.",
    whenShort:
      "adopting or migrating a design system, hard-coded values too many to fix at once",
    hasDemo: false,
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
    group: "Entry",
    signature: "brief -> the surface, each design move run at its stage",
    claudeInvoke: "/design",
    fileCopyInvoke: "design",
    routedBy: [],
    summary: "Plan and run the design moves a new interface surface needs.",
    whenShort: "a new screen or component, typed /design with a brief",
    hasDemo: false,
    pairs: [],
  },
  {
    id: "design/fix-design",
    slug: "fix-design",
    plugin: "design",
    group: "Entry",
    signature:
      "design with faults -> findings with measures, then ordered fixes",
    claudeInvoke: "/fix-design",
    fileCopyInvoke: "fix-design",
    routedBy: [],
    summary:
      "Find what is wrong with a design from evidence, then fix it in order.",
    whenShort: "a design that feels wrong, typed /fix-design",
    hasDemo: false,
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

/** Text a move filter matches against; one definition for the sidebar and the index. */
export const searchText = (m: MoveMeta): string =>
  [m.slug, m.plugin, PLUGIN_INFO[m.plugin].label, m.group, m.signature, m.summary, m.whenShort, m.claudeInvoke].join(" ").toLowerCase();

/** Moves grouped by plugin, then by role group, in registry order. */
export type MoveGroup = { plugin: PluginId; heading: string; items: MoveMeta[] };
export const MOVE_GROUPS: MoveGroup[] = MOVES.reduce<MoveGroup[]>((groups, m) => {
  const group = groups.find((g) => g.plugin === m.plugin && g.heading === m.group);
  if (group) group.items.push(m);
  else groups.push({ plugin: m.plugin, heading: m.group, items: [m] });
  return groups;
}, []);
