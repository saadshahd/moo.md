export type PluginId = "hope" | "hold" | "hunch" | "sound";
export type DomainScope = "domain-agnostic" | "code-specific" | "agent-workflow";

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
  /** Scope badge: domain-agnostic, agent-workflow, or optional code-specific. */
  scope: DomainScope;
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
  { name: string; tagline: string; badge?: string; partHref?: string }
> = {
  hope: {
    name: "hope",
    tagline: "Decision loop and thinking moves. Domain-agnostic.",
  },
  hold: {
    name: "hold",
    tagline: "Comprehension at your own pace. Domain-agnostic.",
    partHref: "parts/hold",
  },
  hunch: {
    name: "hunch",
    tagline: "Experiments that graduate or die.",
    badge: "experimental",
    partHref: "parts/hunch",
  },
  sound: {
    name: "sound",
    tagline: "Optional code-specific taste rules and live tool finder.",
    badge: "optional · code-specific",
    partHref: "parts/sound",
  },
};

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
    scope: "domain-agnostic",
    summary: "Turn a rough ask into a clear work order before planning or building.",
    whenShort: "rough ask, unspoken goal, ambiguous request, before planning",
    hasDemo: true,
    pairs: [
      { id: "moves/clarify", why: "words read two ways" },
      { id: "moves/elicit", why: "you know it but cannot say it yet" },
      { id: "moves/reframe", why: "ask names a step or artifact, not the outcome" },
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
    scope: "domain-agnostic",
    summary: "Decide the approach once the ask is clear and more than one way remains.",
    whenShort: "architecture, technology, design, multiple ways to build, technical path",
    hasDemo: true,
    pairs: [
      { id: "start/intent", why: "the ask itself is still rough" },
      { id: "moves/draft", why: "nothing exists yet to react to" },
      { id: "moves/dissolve", why: "every way gives up something wanted" },
      { id: "moves/dig", why: "choice turns on how the subject behaves" },
      { id: "moves/judge", why: "a claim about an existing option needs a verdict" },
      { id: "moves/inversion", why: "turn failure routes into path constraints" },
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
    scope: "domain-agnostic",
    summary: "Bring how named experts would change the thing in hand, weighed against your taste.",
    whenShort: "tradeoff, stuck choice, second opinion, expert perspectives, blind spots",
    hasDemo: true,
    pairs: [
      { id: "moves/judge", why: "you want a verdict on something that exists" },
      { id: "moves/interrogate", why: "you want a committed proposal attacked" },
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
    scope: "domain-agnostic",
    summary: "Plan the skills an ask needs and invoke each when its condition arrives.",
    whenShort: "multiple skills, multi-stage ask, chain moves, orchestrate session",
    hasDemo: true,
    pairs: [
      { id: "moves/clarify", why: "the ask reads two ways before composing" },
      { id: "start/full", why: "run the fixed intent -> shape -> target pipeline" },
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
    scope: "domain-agnostic",
    summary: "Run the full hope pipeline (intent, shape, target, freeze as needed), then execute.",
    whenShort: "end-to-end pipeline, full loop, start to finish, intent shape target",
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
    routedBy: ["intent", "shape", "compose", "target", "freeze", "elicit", "draft"],
    scope: "domain-agnostic",
    summary: "Turn words that admit two readings into one confirmed ask in a single exchange.",
    whenShort: "ambiguous wording, two interpretations, double-readable, misunderstand",
    hasDemo: true,
    pairs: [
      { id: "moves/elicit", why: "you hold something no reading of your words captures" },
      { id: "moves/interrogate", why: "the ask is concrete and its decisions need testing" },
      { id: "start/intent", why: "the whole ask is rough, not just one phrase" },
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
    routedBy: ["intent", "shape", "target", "clarify", "explain", "draft", "interrogate"],
    scope: "domain-agnostic",
    summary: "Draw out taste or constraints you know when you see them but cannot yet state.",
    whenShort: "hard to articulate, tacit knowledge, vague preference, taste, reaction",
    hasDemo: true,
    pairs: [
      { id: "moves/clarify", why: "you said it, but the words read two ways" },
      { id: "moves/explain", why: "you are missing a settled fact, not holding one" },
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
    scope: "domain-agnostic",
    summary: "Show one settled thing in the fewest small views shaped like the parts themselves.",
    whenShort: "don't understand, walkthrough, mental model, how does this work, diagram",
    hasDemo: true,
    pairs: [
      { id: "moves/elicit", why: "you hold it but cannot put it into words" },
      { id: "moves/judge", why: "you want a verdict, not an explanation" },
      { id: "hold/learn", why: "one short view is not enough; build a quiz or toy" },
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
    scope: "domain-agnostic",
    summary: "Hold an ask to the sources, methods, target, and outside check a top practitioner would set.",
    whenShort: "raise quality, higher standard, missing method, outside check, deeper not bigger",
    hasDemo: true,
    pairs: [
      { id: "start/intent", why: "the ask is still rough" },
      { id: "start/consult", why: "you want more options to pick from, not a higher bar" },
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
    scope: "domain-agnostic",
    summary: "Assemble real cases from context, induce the widest rule they demand, and probe for edge breaks.",
    whenShort: "generalize bug fix, class of problems, rule too narrow, unseen cases",
    hasDemo: true,
    pairs: [
      { id: "moves/reduce", why: "the set is closed and the text should get shorter" },
      { id: "moves/anchor", why: "the rule covers the class but takes judgment to apply" },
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
    scope: "domain-agnostic",
    summary: "Build the smallest complete version to react to, naming every choice made on your behalf.",
    whenShort: "cannot specify up front, prototype, strawman, mark up, choices surfaced",
    hasDemo: true,
    pairs: [
      { id: "moves/clarify", why: "words read two ways before building anything" },
      { id: "moves/elicit", why: "the missing piece lives in you, not a draft" },
      { id: "moves/judge", why: "the thing already exists and needs a verdict" },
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
    scope: "domain-agnostic",
    summary: "Restate a problem off its default framing by changing subject, level, or scope.",
    whenShort: "every option loses, ask names a step not outcome, XY problem, stuck framing",
    hasDemo: true,
    pairs: [
      { id: "moves/dissolve", why: "the frame is chosen, but a trade-off looks forced" },
      { id: "moves/judge", why: "a claim inside the frame needs a verdict" },
      { id: "moves/explain", why: "the frame holds and you lack a settled fact" },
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
    scope: "domain-agnostic",
    summary: "Rewrite a subjective rule so any two readers, or a machine, apply it identically.",
    whenShort: "subjective rule, vague criterion, clean, reasonable, checkable, falsifiable",
    hasDemo: true,
    pairs: [
      { id: "moves/widen", why: "the problem is missing cases, not checkability" },
      { id: "moves/target", why: "embed anchored rules in an unwatched run contract" },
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
    scope: "domain-agnostic",
    summary: "Re-derive existing prose from what it must cover until every remaining cut loses coverage.",
    whenShort: "too long, bloated doc, compress, tighten spec, shorten without losing meaning",
    hasDemo: true,
    pairs: [
      { id: "moves/widen", why: "unseen cases are coming and coverage must grow" },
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
    scope: "domain-agnostic",
    summary: "List the fewest actions that guarantee failure, then negate each into one imperative.",
    whenShort: "goal keeps failing, pre-mortem, failure modes, constraints, guardrails",
    hasDemo: true,
    pairs: [
      { id: "start/shape", why: "append negated lines as path constraints" },
      { id: "moves/interrogate", why: "attack a committed proposal's specific decisions" },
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
    scope: "domain-agnostic",
    summary: "Restate a stuck problem entirely in a distant field's vocabulary to expose hidden gaps.",
    whenShort: "going in circles, trapped in vocabulary, fresh metaphor, analogy, blind spot",
    hasDemo: true,
    pairs: [
      { id: "moves/reframe", why: "change subject, level, or scope inside the same domain" },
      { id: "moves/dig", why: "build a working model on the real problem instead" },
      { id: "moves/explain", why: "the answer is already settled in home terms" },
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
    scope: "domain-agnostic",
    summary: "Steelman a committed proposal, then press every undefended decision one at a time.",
    whenShort: "pressure-test plan, challenge proposal, defend decisions, red-team design",
    hasDemo: true,
    pairs: [
      { id: "moves/judge", why: "you want a verdict, not to defend the proposal" },
      { id: "moves/elicit", why: "you have not committed yet and hold tacit taste" },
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
    scope: "domain-agnostic",
    summary: "Separate the two conflicting needs in time, place, or scope so neither side is given up.",
    whenShort: "trade-off, dilemma, either-or, compromise, keep both sides, contradiction",
    hasDemo: false,
    pairs: [
      { id: "moves/reframe", why: "every option loses because the problem arrived badly framed" },
      { id: "start/consult", why: "you want named experts' angles on the choice" },
      { id: "start/shape", why: "compare the dissolved design against other paths" },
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
    scope: "domain-agnostic",
    summary: "Build the smallest representation that works the real problem, keeping only claims checked against it.",
    whenShort: "no source has the answer, answers without why, build notation, experiment, insight",
    hasDemo: false,
    pairs: [
      { id: "moves/explain", why: "a source in reach already holds the answer" },
      { id: "moves/widen", why: "cases are in hand and you need a rule over them" },
      { id: "moves/shift", why: "nothing can be built and the vocabulary is the trap" },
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
    scope: "agent-workflow",
    summary: "Keep deciding in your main thread while subagents execute and every return is verified.",
    whenShort: "delegate work, spawn subagents, protect context window, compaction, verify returns",
    hasDemo: true,
    pairs: [
      { id: "moves/readback", why: "check every subagent prompt before dispatch" },
      { id: "moves/target", why: "work will run unwatched with an objective" },
      { id: "hunch/pin", why: "copy settled session facts verbatim into subagent orders" },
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
    scope: "domain-agnostic",
    summary: "Define one mechanical observable, guardrails, and cheat checks before work runs unsupervised.",
    whenShort: "unsupervised run, overnight loop, autonomous agent, reward hacking, pass criteria",
    hasDemo: true,
    pairs: [
      { id: "moves/anchor", why: "replace subjective pass criteria with mechanical checks" },
      { id: "moves/judge", why: "audit whether the cheapest pass is the real work" },
      { id: "moves/draft", why: "draft the contract with every assumption surfaced" },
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
    scope: "domain-agnostic",
    summary: "Hand text to a fresh reader who never saw the chat and fix every line they misread or guessed.",
    whenShort: "handoff prompt, work order, memory note, ambiguity check, fresh eyes",
    hasDemo: false,
    pairs: [
      { id: "start/intent", why: "runs readback before handing over a work order" },
      { id: "moves/router", why: "runs readback on every prompt before dispatch" },
      { id: "moves/reduce", why: "shrink verified text without losing coverage" },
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
    scope: "domain-agnostic",
    summary: "Summarize finished work directly from its artifacts so a decider sees change, size, confidence, and risk fast.",
    whenShort: "PR summary, review brief, decision summary, blast radius, merge decision",
    hasDemo: false,
    pairs: [
      { id: "hold/grasp", why: "the reader must understand deeply, not just decide" },
      { id: "moves/judge", why: "the reader wants a committed verdict on soundness" },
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
    scope: "domain-agnostic",
    summary: "Snapshot moving external state read-only into observed facts and explicit open gaps.",
    whenShort: "live logs, database, queue, third-party API, stale state, moving repo tree",
    hasDemo: true,
    pairs: [
      { id: "moves/clarify", why: "the slice of outside state reads two ways" },
      { id: "moves/draft", why: "separate observed facts from gaps and conclusions" },
      { id: "moves/judge", why: "verify no value in the snapshot was invented" },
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
    routedBy: ["shape", "consult", "draft", "reframe", "interrogate", "target", "freeze", "brief"],
    scope: "domain-agnostic",
    summary: "Inspect the real artifact in place and commit to one verdict backed by one or two deciding facts.",
    whenShort: "evaluate claim, verdict, audit, fact-check, no it-depends, run real code",
    hasDemo: true,
    pairs: [
      { id: "moves/draft", why: "nothing exists yet to examine" },
      { id: "moves/explain", why: "you want understanding, not a ruling" },
      { id: "moves/interrogate", why: "you committed to it and want decisions pressed" },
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
    routedBy: [],
    scope: "domain-agnostic",
    summary: "Identify what kind of understanding is missing and route to grasp, toy, or land.",
    whenShort: "understand deeply, own the output, pick walkthrough or toy or deck",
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
    scope: "domain-agnostic",
    summary: "Build a self-contained HTML walkthrough in conceptual order with an interactive quiz.",
    whenShort: "study PR, learn paper, quiz myself, deep comprehension, literate guide",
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
    scope: "domain-agnostic",
    summary: "Build a single-behavior interactive page where you predict, step, and scrub internals live.",
    whenShort: "interactive simulator, stepper, sliders, intuition, predict before pressing",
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
    scope: "domain-agnostic",
    summary: "Build a stepped HTML visual deck designed so an audience leaves holding one thing.",
    whenShort: "presentation, deck, teach team, one takeaway, visual slides, audience",
    hasDemo: false,
    pairs: [
      { id: "hold/grasp", why: "the audience is just you and you want depth plus a quiz" },
      { id: "hold/toy", why: "the gap is how a dynamic behaves" },
      { id: "moves/explain", why: "one diagram in chat makes the point" },
    ],
  },
  {
    id: "hold/say",
    slug: "say",
    plugin: "hold",
    group: "Comprehension",
    signature: "spoken take -> what a listener heard + sentences to say",
    claudeInvoke: "/hold:say",
    fileCopyInvoke: "say",
    routedBy: [],
    scope: "domain-agnostic",
    summary: "Show what a listener heard from your spoken take and hand back sentences to say so the point lands in your voice.",
    whenShort: "interview answer, rehearse, explain out loud, pitch, hard to follow, recording",
    hasDemo: false,
    pairs: [
      { id: "hold/learn", why: "you cannot say it yet because you do not understand it" },
      { id: "hold/land", why: "the audience should see slides, not hear you" },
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
    scope: "agent-workflow",
    summary: "Split one destination across concurrent agents and land only after you inspect every detail merged.",
    whenShort: "parallel agents, worktrees, swarm, concurrent work, multi-agent flight",
    hasDemo: false,
    pairs: [
      { id: "moves/router", why: "dispatch and verify pieces turn by turn in chat" },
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
    scope: "agent-workflow",
    summary: "Copy only the settled session facts a task depends on, word for word, into another agent's prompt.",
    whenShort: "subagent context, settled facts, prompt handoff, prevent drift",
    hasDemo: false,
    pairs: [
      { id: "moves/router", why: "writes and dispatches subagent prompts" },
      { id: "moves/readback", why: "test the whole subagent prompt with a fresh reader" },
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
    scope: "agent-workflow",
    runtimeNote: "Claude Code only (reads transcripts, reverts, and review comments).",
    summary: "Count what slowed agents down over the last day, week, or month and leave one fix on a branch.",
    whenShort: "nightly job, recurring friction, workflow bottleneck, transcripts",
    hasDemo: false,
    pairs: [
    ],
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
    scope: "code-specific",
    runtimeNote: "Needs bun (runs everystate via bunx).",
    summary: "Model a stateful flow in TLA+, check invariants across every event order, and chart bug paths in plain words.",
    whenShort: "state machine, protocol, retry loop, race condition, TLA+, formal verification",
    hasDemo: false,
    pairs: [
      { id: "sound/find", why: "pick a verifier or proof tool when the question is not event order" },
      { id: "moves/target", why: "use a model checker as the strongest check for order promises" },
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
    scope: "code-specific",
    summary: "Probe any codebase's stack, propose only rules with verified code surfaces, and install confirmed rules, lint checks, and hooks.",
    whenShort: "install code taste, repo rules, linter setup, oxlint, eslint, pre-commit gates",
    hasDemo: false,
    pairs: [
      { id: "sound/prime", why: "load the installed rules before editing code" },
      { id: "sound/review", why: "check diffs or sweep tests and comments against them" },
      { id: "sound/stack", why: "find tools for manual steps in the same repo" },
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
    scope: "code-specific",
    summary: "Browse .claude/sound/ before writing or editing code and load every rule governing the surfaces you touch.",
    whenShort: "before coding, load taste rules, coding standards, architecture rules",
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
    scope: "code-specific",
    summary: "Check a staged diff, commit range, or test/comment sweep against installed .claude/sound/ rules and lint hits.",
    whenShort: "code review, pre-commit, staged diff, prune tests, audit comments, complexity",
    hasDemo: false,
    pairs: [
      { id: "sound/setup", why: "install or refresh the rules being reviewed against" },
      { id: "sound/prime", why: "follow rules up front before writing the diff" },
      { id: "moves/judge", why: "need a single verdict on a specific claim outside taste rules" },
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
    scope: "code-specific",
    summary: "Search live registries and score candidates on text-runnability, read-back, license, tests, and provenance.",
    whenShort: "pick library, choose CLI, find MCP server, compare packages, tool search",
    hasDemo: false,
    pairs: [
      { id: "sound/stack", why: "run find across every manual step in a repo" },
      { id: "moves/judge", why: "verify a claim about a tool already in the repo" },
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
    scope: "code-specific",
    summary: "List manual steps in a project, run sound:find in parallel, and write verified tool picks into CLAUDE.md.",
    whenShort: "automate manual steps, repo tooling audit, CLAUDE.md tools section",
    hasDemo: false,
    pairs: [
      { id: "sound/find", why: "search for a tool for one specific need" },
      { id: "sound/setup", why: "install code taste rules alongside tools" },
    ],
  },
];

export const MOVES_BY_ID = new Map<string, MoveMeta>(MOVES.map((m) => [m.id, m]));
export const MOVES_BY_SLUG = new Map<string, MoveMeta>(MOVES.map((m) => [m.slug, m]));

// Build-time integrity check: every related move link must resolve to a real move.
for (const move of MOVES) {
  for (const rel of move.pairs) {
    if (!MOVES_BY_ID.has(rel.id)) {
      throw new Error(`move-registry.ts: ${move.id} references unknown move "${rel.id}"`);
    }
  }
}

export function getMove(id: string): MoveMeta {
  const m = MOVES_BY_ID.get(id);
  if (!m) throw new Error(`move-registry.ts: unknown move "${id}"`);
  return m;
}
