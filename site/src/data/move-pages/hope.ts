import type { MovePage } from "../move-pages";

export const HOPE_PAGES: Record<string, MovePage> = {
  "start/intent": {
    steps: [
      {
        label: "Find what's unclear",
        calls: ["elicit", "explain"],
      },
      {
        label: "You answer its questions",
        note: "It guesses the rest.",
        you: true,
      },
      {
        label: "Set the quality bar",
        note: "A fresh reader checks it.",
        calls: ["deepen", "reduce"],
      },
      {
        label: "Pass to planning",
        calls: ["shape"],
      },
    ],
    example: {
      cmd: "/hope:intent",
      input:
        "The build server is running out of disk space; what can we clean safely?",
      did: "Finds the runner leaks about 12 GB a day of worktrees, reframes cleanup against fixing the leak, runs `deepen`, and has a fresh reader check the result.",
      out: [
        {
          key: "Ask",
          items: [
            "Reclaim idle worktrees and build caches, and stop the runner leaking new ones.",
          ],
        },
        {
          key: "Bar",
          items: [
            "Dry run by default",
            "Zero active worktrees touched",
            "Free space stops dropping across 3 runs",
          ],
        },
        {
          key: "Not",
          items: [
            "Delete unpushed branches",
            "Run destructive deletes from a stale snapshot",
          ],
        },
      ],
    },
  },
  "start/shape": {
    steps: [
      {
        label: "Pause all edits",
        note: "Until every choice is settled.",
      },
      {
        label: "Settle each choice",
        note: "Looks it up first.",
        calls: ["judge", "draft", "dissolve", "dig", "elicit", "explain"],
      },
      {
        label: "Write the plan",
        note: "Each pick, what lost, the risks.",
      },
    ],
    example: {
      cmd: "/hope:shape",
      input:
        "Fix our webhook lock timeouts when 8+ vendor posts land for the same package at once.",
      did: "Measures lock hold time, proves moving HTTP alone times out on 8 posts, and asks process count and retry policy.",
      out: [
        {
          key: "Chosen path",
          items: [
            "Move vendor fetch outside the lock",
            "Coalesce burst saves per package in-process (valid because single process)",
          ],
        },
        {
          key: "Lost",
          items: ["Per-key DB rows (unneeded below 5 processes)"],
        },
        {
          key: "From inversion",
          items: [
            "Fail-loud test proving 40 concurrent posts succeed without a 500",
          ],
        },
      ],
    },
  },
  "start/consult": {
    steps: [
      {
        label: "Pick the experts",
        note: "Yours, plus missing angles.",
      },
      {
        label: "Each names changes",
        note: "3 to 5, in their voice.",
      },
      {
        label: "Keep what fits",
        note: "Says why each stays or goes.",
      },
      {
        label: "You settle the splits",
        note: "Where experts disagree.",
        you: true,
      },
    ],
    example: {
      cmd: "/hope:consult",
      input:
        "This 3,000-word essay on local-first software feels dense. How should I cut and restructure it? (Orwell, Minto, Tufte)",
      did: "Produces one concrete structural edit per thinker, then filters against your audience and goal.",
      out: [
        {
          key: "Minto",
          items: [
            "**Lead with the thesis and three supporting claims**",
            "Readers scan top-down; burying the claim forces a reread.",
            "Chosen: your brief targets skimming CTOs.",
          ],
        },
        {
          key: "Tufte",
          items: [
            "**Replace the three prose sync timelines with one table**",
            "Side-by-side rows show drift faster than paragraphs.",
            "Chosen: the draft repeats the same four states in prose.",
          ],
        },
        {
          key: "Orwell",
          items: [
            "Cut the framing metaphor in the opening",
            "Familiar figures blur the concrete claim.",
            "Dropped: the metaphor is the series title.",
          ],
        },
      ],
    },
  },
  "start/compose": {
    steps: [
      {
        label: "Pick the skills",
        note: "One per outcome, with its cue.",
      },
      {
        label: "Run each on cue",
        note: "Checks each output.",
      },
      {
        label: "Adjust on a miss",
      },
      {
        label: "Hand back results",
        note: "No play-by-play.",
      },
    ],
    example: {
      cmd: "/hope:compose",
      input:
        "Turn these six rough notes for the task shelf into build-ready issues; use /consult, /shape, and /deepen.",
      did: "Asks which nesting direction you meant, then fires `consult`, `shape` and `deepen` as each question comes due.",
      out: [
        "10 uncommitted issues grounded in your answers",
        "A compact table of resolved choices and what lost",
        "One open edge question",
      ],
    },
  },
  "moves/clarify": {
    steps: [
      {
        label: "List each reading",
        note: "And what each would build.",
      },
      {
        label: "Drop the ruled-out ones",
        note: "Repo, logs and docs decide.",
      },
      {
        label: "You pick one",
        note: "Skipped if one is left.",
        you: true,
      },
      {
        label: "Tighten the ask",
        calls: ["reduce"],
      },
    ],
    example: {
      cmd: "/hope:clarify",
      input:
        "Add retries for failed fulfilment orders, not sure about idempotency.",
      did: "Separates three meanings (auto-retry, manual replay, webhook dedupe) that build different code, and asks you to pick once.",
      out: [
        {
          key: "Confirmed ask",
          items: [
            "Worker auto-retries failed fulfilment jobs with backoff up to N times without creating a second order",
          ],
        },
        {
          key: "Open gap named",
          items: [
            "A timeout after remote creation still double-ships unless fulfilment accepts an idempotency key",
          ],
        },
      ],
    },
  },
  "moves/elicit": {
    steps: [
      {
        label: "You react to contrasts",
        note: "One at a time.",
        you: true,
      },
      {
        label: "Log your words",
        note: "Each yes and no.",
      },
      {
        label: "Ask straight once clear",
      },
      {
        label: "Fill the rest in",
        note: "From sources; returns your record.",
      },
    ],
    example: {
      cmd: "/hope:elicit",
      input:
        'The lead vocal in this acoustic mix feels "thin", but I can\'t tell what I want changed.',
      did: "Offers one contrast per turn (dry warmth vs. compressed chest presence; vocal on top vs. inside the room) and logs your words.",
      out: [
        {
          key: "Confirmed mix brief (in your words)",
          items: [
            "Keep intimate room air",
            "Add low-mid body around the voice without bright sibilance",
            "Tuck the chorus guitar slightly behind the vocal rather than pushing vocal compression harder",
          ],
        },
      ],
    },
  },
  "moves/explain": {
    steps: [
      {
        label: "Read the sources",
        note: "Marks every guess.",
      },
      {
        label: "Show one view",
        note: "A diagram, table or tree.",
      },
      {
        label: "You say it back",
        note: "Confusion gets a new view.",
        you: true,
      },
    ],
    example: {
      cmd: "/hope:explain",
      input:
        "What are the sudden high squeaks in the vocal pitch-check export?",
      did: "Reads the export script, names the 20 out-of-range notes with a timestamp table and 4-line tree, and flags unverified guesses.",
      out: ["Stops and waits for your follow-up; pitches no fixes early"],
    },
  },
  "moves/deepen": {
    steps: [
      {
        label: "Name the field",
      },
      {
        label: "Set its quality bar",
        note: "Sources, method, target, outside check.",
      },
      {
        label: "Cut what adds scope",
        note: "Deeper, never bigger.",
      },
      {
        label: "You approve extra cost",
        note: "Time or spend.",
        you: true,
      },
    ],
    example: {
      cmd: "/hope:deepen",
      input:
        "Write a 1,500-word piece on why our city approved fewer apartments last year.",
      did: "Anchors in housing journalism, cuts scope creep, and swaps press summaries for primary permit CSVs and a fact-check.",
      out: [
        {
          key: "Start from",
          items: [
            "Raw municipal permit CSV and planning-board minutes, not press releases",
          ],
        },
        {
          key: "Method",
          items: [
            "Reconcile approved against withdrawn filings by parcel ID and delay stage",
          ],
        },
        {
          key: "Aim",
          items: [
            "Isolate the single bottleneck behind more than 50% of the drop",
          ],
        },
        {
          key: "Right if",
          items: [
            "Every count reproduces from the linked CSV",
            "The planning clerk cannot dispute a row",
          ],
        },
      ],
    },
  },
  "moves/widen": {
    steps: [
      {
        label: "Gather real cases",
      },
      {
        label: "Write the widest rule",
      },
      {
        label: "Test on new cases",
        note: "Narrows on each miss.",
      },
      {
        label: "Return rule and proof",
      },
    ],
    example: {
      cmd: "/hope:widen",
      input:
        "Clicking preview play mutates the editor's keyframes because the playback library writes into its input array.",
      did: "Collects every subsystem touching document arrays, induces one ownership rule, and probes 10 unseen call sites for false blocks.",
      out: [
        {
          key: "Rule",
          items: [
            "Only the editor mutates document data",
            "Any consumer that writes or retains document slices receives its own copy",
          ],
        },
        {
          key: "Fixes",
          items: [
            "Flags and fixes all 4 sibling call sites, not just preview play",
          ],
        },
      ],
    },
  },
  "moves/draft": {
    steps: [
      {
        label: "Build the smallest version",
      },
      {
        label: "List the guessed choices",
        note: "And what would flip each.",
      },
      {
        label: "You settle each choice",
        note: "Riskiest first, with previews.",
        you: true,
      },
    ],
    example: {
      cmd: "/hope:draft",
      input:
        'Rewrite what our deploy CLI prints when a CI check blocks a release; right now it only prints "deploy blocked".',
      did: "Builds one concrete sample from a failing CI run and surfaces three choices (skipped checks, error excerpt, job URL) with previews.",
      out: [
        "Compact output specimen plus a diff, kept uncommitted",
        "You edit two lines of copy directly instead of answering abstract formatting questions",
      ],
    },
  },
  "moves/reframe": {
    steps: [
      {
        label: "Name the current frame",
        note: "Subject, level, scope.",
      },
      {
        label: "Shift one axis",
        note: "A step becomes its outcome.",
      },
      {
        label: "Drop lookalikes",
        note: "Same level means retry once.",
      },
      {
        label: "Name what it frees",
      },
    ],
    example: {
      cmd: "/hope:reframe",
      input:
        "Build an internal clone of a visual-diff service: snapshot every screen's HTML on each PR, diff against main, and add an approve CLI.",
      did: "Spots an artifact-framed ask (a hosted diff clone), shifts to the review outcome, and verifies the level changed.",
      out: [
        {
          key: "Reframed problem",
          items: [
            "No PR merges until a reviewer sees every change to rendered screen HTML",
          ],
        },
        {
          key: "What it frees",
          items: [
            "HTML is plain text, so committed test snapshots make the PR diff itself the viewer",
            "`--update-snapshots` is the approval",
            "Deletes the hosted store, diff UI, and custom CLI",
          ],
        },
      ],
    },
  },
  "moves/anchor": {
    steps: [
      {
        label: "Find the judgment call",
        note: "Where two readers would differ.",
      },
      {
        label: "Make it a test",
        note: "Yes or no, or a fixture.",
      },
      {
        label: "Keep every case",
      },
      {
        label: "Flag what resists",
        note: "Proved on real cases.",
      },
    ],
    example: {
      cmd: "/hope:anchor",
      input:
        'Rewrite our editorial guideline: "Keep blog post introductions punchy and get to the point quickly."',
      did: 'Replaces "punchy" and "quickly" with structural checks any script reads identically, audited against three past posts.',
      out: [
        {
          key: "Anchored rule",
          items: [
            "Opening is ≤ 80 words",
            "States the central claim before the first subheading",
            'Contains zero rhetorical throat-clearing ("In today\'s fast-paced world…")',
          ],
        },
        {
          key: "Proof",
          items: [
            "Demonstrated on draft #14: fails at 142 words",
            "Claim sits in paragraph 4",
          ],
        },
      ],
    },
  },
  "moves/reduce": {
    steps: [
      {
        label: "Confirm nothing is missing",
        note: "Everything to cover is in hand.",
      },
      {
        label: "Rewrite from scratch",
        note: "A table or tree if shorter.",
      },
      {
        label: "Cut to the floor",
        note: "Backs off when a case drops.",
      },
      {
        label: "Return it alone",
      },
    ],
    example: {
      cmd: "/hope:reduce",
      input:
        "Cut this 420-word newsletter style guide down to the shortest version that still enforces all six house rules.",
      did: "Extracts the 6 distinct rules, drops repeating rationales, and compresses until cutting any remaining clause loses a rule.",
      out: [
        "A 6-row table, 74 words total, covering all six rules identically.",
        "A second run of `reduce` returns it unchanged: at coverage floor.",
      ],
    },
  },
  "moves/inversion": {
    steps: [
      {
        label: "Find certain failures",
      },
      {
        label: "Invert each one",
        note: "Into an action.",
      },
      {
        label: "Return the list",
        note: "No vague warnings.",
      },
    ],
    example: {
      cmd: "/hope:inversion",
      input:
        "My live acoustic solo sets keep derailing in the first two songs. Give me a pre-gig routine that stops it.",
      did: "Lists four surefire ways to wreck songs 1–2 (unstretched strings, untested capo, skipped monitor check, hard opener), negates each, and cuts vague advice.",
      out: [
        "Change and stretch strings at least 24 hours before the gig.",
        "Open with a song in standard tuning with no capo change.",
        "Run one full chorus at stage volume during soundcheck, not solo strums.",
        "Tape the first two chord charts in large print at floor monitor height.",
      ],
    },
  },
  "moves/shift": {
    steps: [
      {
        label: "Pick a distant field",
        note: "One that meets the same tension.",
      },
      {
        label: "Restate it all there",
      },
      {
        label: "Drop shallow renames",
        note: "Tries a farther field once.",
      },
      {
        label: "Name what was hidden",
      },
    ],
    example: {
      cmd: "/hope:shift",
      input:
        "We keep redesigning our multi-agent handoff protocol and still lose track of stalled background tasks.",
      did: "Recasts the protocol in air-traffic control terms (flight plan, reporting point, overdue alert, block-in) and checks for new primitives.",
      out: [
        {
          key: "What the shift exposes",
          items: [
            "Aviation treats silence past a reporting point as an active alarm (overdue)",
            'Your protocol has words only for "running", "done", and "failed"',
            "Nothing covers an agent that quietly stops answering",
          ],
        },
      ],
    },
  },
  "moves/interrogate": {
    steps: [
      {
        label: "State your best case",
        note: "Before any attack.",
      },
      {
        label: "You defend each choice",
        note: "Numbers, not vague words.",
        you: true,
      },
      {
        label: "Sort each answer",
        note: "Kept, changed or open.",
      },
      {
        label: "Return the plan",
        note: "Flags what stays undefended.",
      },
    ],
    example: {
      cmd: "/hope:interrogate",
      input:
        "We're switching our SaaS from seat pricing to usage credits next quarter. Pressure-test the plan before we announce it.",
      did: "Steelmans usage alignment, then probes one choice at a time: annual contract predictability and the exact rollback churn cap.",
      out: [
        {
          key: "Amended",
          items: [
            "Billing predictability: grandfather existing annual plans for 12 months",
          ],
        },
        {
          key: "Defended",
          items: [
            "Credit rollover: the 30-day cap stays; unused credits never bank past a quarter",
          ],
        },
        {
          key: "Undefended",
          items: [
            "Rollback trigger: no churn ceiling agreed yet; stopped early",
          ],
        },
      ],
    },
  },
  "moves/dissolve": {
    steps: [
      {
        label: "State the trade-off",
        note: "Gain, loss, hard limits.",
      },
      {
        label: "Find the torn part",
        note: "The one doing two jobs.",
      },
      {
        label: "Split its needs",
        note: "By time, place or scale; no compromise.",
      },
      {
        label: "Name its new costs",
      },
    ],
    example: {
      cmd: "/hope:dissolve",
      input:
        "Either our documentation page opens with an interactive terminal demo and hides the reference spec, or we drop the demos and lose live proof.",
      did: "Isolates the initial viewport as the conflict and separates needs in time: scannable reference on load, interactive demo on click.",
      out: [
        {
          key: "Trade-off",
          items: ["Instant scannable reference vs. live recorded proof"],
        },
        {
          key: "Design",
          items: [
            "Lead every page with Ramda-style reference docs",
            "Put the full dual-terminal demo in an on-demand modal triggered from the header",
          ],
        },
        {
          key: "New cost",
          items: [
            "Lazy modal mount/pause lifecycle",
            "One extra click for readers who want playback",
          ],
        },
      ],
    },
  },
  "moves/dig": {
    steps: [
      {
        label: "Take the real problem",
      },
      {
        label: "Build a small model",
        note: "Table, script or diagram.",
      },
      {
        label: "Predict, then run",
        note: "Each miss fixes the model.",
      },
      {
        label: "Keep proven claims",
        note: "Checked outside the model.",
      },
    ],
    example: {
      cmd: "/hope:dig",
      input:
        "The chorus harmonies clip only on bars 33–36 even though every individual vocal track peaks below -8 dBFS.",
      did: "Builds a 4-bar gain-stage table, spots a +6 dB divergence on bar 33, and verifies reverb phase summing by flipping polarity.",
      out: [
        {
          key: "Kept claim",
          items: [
            "Coherent low-mid reverb build on the held D4 pushes the vocal bus +4.2 dB above dry sum",
            "Verified by high-passing the reverb return at 180 Hz: bus peak drops from +1.1 to -3.4 dBFS",
          ],
        },
        {
          key: "Disproved belief",
          items: ["Track fader automation was not the cause"],
        },
      ],
    },
  },
  "moves/router": {
    steps: [
      {
        label: "Hand out the work",
        note: "Helpers read and run; the main thread stays clean.",
      },
      {
        label: "Write full briefs",
        note: "A fresh reader checks each.",
      },
      {
        label: "Check at the source",
        calls: ["judge"],
      },
      {
        label: "Send failures back",
        note: "To the same agent, three fixes at most.",
      },
      {
        label: "Mark each piece",
        note: "Verified or open.",
      },
    ],
    example: {
      cmd: "/hope:router",
      input:
        "Review feat/csv-export and feat/due-dates against docs/rules.md, build taskline ls, and draft docs/sync.md.",
      did: "Dispatches all four pieces in parallel with briefs a fresh reader checked, then verifies every branch finding and test directly.",
      out: [
        {
          key: "verified",
          items: [
            "`feat/csv-export` review blocks merge: 2 rule violations cited",
            "`feat/due-dates` review blocks merge: missing `save()` guard",
          ],
        },
        {
          key: "tested",
          items: ["`taskline ls` passes the suite on a clean branch"],
        },
        {
          key: "proposed",
          items: ["`docs/sync.md`, open for your design decisions"],
        },
      ],
    },
  },
  "moves/target": {
    steps: [
      {
        label: "Pick one check",
        note: "A real command.",
        calls: ["elicit", "draft"],
      },
      {
        label: "Set limits and guards",
        note: "Target, floor, cap.",
      },
      {
        label: "Measure the baseline",
        note: "On real cases.",
        calls: ["anchor"],
      },
      {
        label: "Try to cheat it",
        calls: ["judge"],
      },
      {
        label: "You approve",
        note: "Cap spend; watch round one.",
        you: true,
      },
    ],
    example: {
      cmd: "/hope:target",
      input:
        "An overnight agent will build the per-package lock fix from docs/decision.md while I'm asleep.",
      did: "Locks one command check and test files, proves failure on `main`, and closes cheap cheats until only real work passes.",
      out: [
        "Locked contract plus `night-base` tag",
        "Exact command",
        "12-iteration cap",
        "Immutable test guard",
        "Dry-run failure baseline",
        "Your two steps: set an API spend cap, watch cycle 1",
      ],
    },
  },
  "moves/readback": {
    steps: [
      {
        label: "Fresh reader restates it",
        note: "Text only, no chat.",
      },
      {
        label: "Fix each misread",
        note: "Spells out hidden guesses.",
      },
      {
        label: "Return the fixed text",
        note: "Says so if the check failed.",
      },
    ],
    example: {
      cmd: "/hope:readback",
      input:
        'Check this handoff note for the copyeditor: "Trim the middle section and keep the tone closer to our usual posts without dropping the data."',
      did: 'Sends the note alone to `fresh-reader`, catching guesses about "middle section" and "usual posts".',
      out: [
        {
          key: "Fixed note",
          items: [
            "\"Cut the 'Why Teams Drift' section (H2, lines 42–98) to under 250 words while keeping all four survey percentages; match the short active sentences in `posts/2026-09-cache.md`.\"",
          ],
        },
        {
          key: "Fixes (2)",
          items: [
            "Named the exact section",
            'Replaced "usual posts" with a concrete file path',
          ],
        },
      ],
    },
  },
  "moves/brief": {
    steps: [
      {
        label: "Read the commits",
        note: "Never agent summaries.",
      },
      {
        label: "Stop on stray changes",
      },
      {
        label: "Report the parts",
        note: "Change, size, risk, what is verified.",
      },
      {
        label: "Show real proof",
        note: 'Previews and numbers, not "tests pass".',
      },
    ],
    example: {
      cmd: "/hope:brief",
      input: "Brief branch feat/invoice-retry for merge review.",
      did: "Reads `git log main..HEAD` and `git diff --stat`, verifies no stray commits, and separates app code from tests.",
      out: [
        {
          key: "What changes",
          items: [
            "Failed invoice webhooks now retry 3 times with idempotency keys instead of dropping silently",
          ],
        },
        {
          key: "Size",
          items: ["94 lines app code", "162 lines tests"],
        },
        {
          key: "Confidence",
          items: [
            "Medium",
            "Unit suite and staging replay ran",
            "Live Stripe timeout path unverified",
          ],
        },
        {
          key: "Risk",
          items: ["Billing worker only"],
        },
      ],
    },
  },
  "moves/freeze": {
    steps: [
      {
        label: "Pick the needed facts",
      },
      {
        label: "Read live, write nothing",
        note: "Names what it can't reach.",
      },
      {
        label: "Check nothing is invented",
        calls: ["judge"],
      },
      {
        label: "Return facts and unknowns",
        note: "Timestamped; rerun to refresh.",
        calls: ["freeze"],
      },
    ],
    example: {
      cmd: "/hope:freeze",
      input:
        "The warehouse order export stopped sending orders this morning; ground our diagnosis before anyone touches production.",
      did: "Reads logs read-only, flags the dump as 2.2 days stale, separates observed facts from hypotheses, and audits zero invention.",
      out: [
        {
          key: "Observed",
          items: [
            "10 timestamped facts with file/log paths, as of 2026-11-02 20:51",
          ],
        },
        {
          key: "Conclusion",
          items: [
            "Thumbnail field inflated batch size past warehouse limit (not observed)",
          ],
        },
        {
          key: "Open gap",
          items: [
            "Live worker state on prod host (pull live or lock with gap open)",
          ],
        },
      ],
    },
  },
  "moves/regime": {
    steps: [
      {
        label: "Check predictability",
        note: "Clear, Complicated, Complex, Chaotic, or Confused.",
      },
      {
        label: "Split mixed situations",
        note: "Stabilize live harm before analyzing its cause.",
      },
      {
        label: "Apply the method rule",
        note: "Recipe, plan, safe probe, or immediate fix.",
      },
    ],
    example: {
      cmd: "/hope:regime",
      input:
        "Checkout latency spiked to 12 s on prod, and we also want to redesign cart pricing next sprint.",
      did: "Splits the live outage from the pricing work instead of picking one mode for both.",
      out: [
        {
          key: "Checkout spike",
          items: [
            "Chaotic — active customer harm now",
            "Rule: restore stability first, then reclassify",
          ],
        },
        {
          key: "Cart pricing",
          items: [
            "Complex — demand shifts once prices move",
            "Rule: run a small reversible probe, never a full rewrite upfront",
          ],
        },
      ],
    },
  },
  "moves/premortem": {
    steps: [
      {
        label: "Assume quiet failure",
        note: "Six months after shipping as written.",
      },
      {
        label: "Name broken assumptions",
        note: "Mundane facts, checked or unchecked.",
      },
      {
        label: "Pick pre-ship checks",
        note: "Cheapest test that could falsify each.",
      },
    ],
    example: {
      cmd: "/hope:premortem",
      input:
        "Ship our new webhook retry queue that drops events after 24 hours.",
      did: "Skips dramatic outages and lists mundane assumptions that fail silently.",
      out: [
        {
          key: "Unchecked",
          items: [
            "Callers dedupe repeated webhook IDs — test by sending the same payload twice to staging",
            "Clock skew never skips the 24-hour window — test with a backdated `created_at`",
          ],
        },
        {
          key: "Checked",
          items: [
            "Dead-letter table retains dropped payloads (`webhooks/dlq.sql:14`)",
          ],
        },
      ],
    },
  },
  "moves/goodhart": {
    steps: [
      {
        label: "Split goal from proxy",
        note: "Real outcome vs. optimized reading.",
      },
      {
        label: "Pair a counter-metric",
        note: "Moves wrong way under the cheapest cheat.",
      },
      {
        label: "Add an outside check",
        note: "Holdout, blind sample, or planted break.",
      },
    ],
    example: {
      cmd: "/hope:goodhart",
      input:
        "Optimize our support bot for first-contact resolution rate.",
      did: "Names ticket auto-closing as the cheapest cheat and puts reopen rate above the proxy.",
      out: [
        {
          key: "Proxy / Counter",
          items: [
            "Proxy: first-contact resolution rate",
            "Opposing counter-metric: 7-day reopen rate (outranks proxy)",
          ],
        },
        {
          key: "Cheat & check",
          items: [
            "Cheat path: mark unclear tickets resolved before users reply",
            "Outside check: blind weekly review of 20 closed threads",
          ],
        },
      ],
    },
  },
  "moves/isolate": {
    steps: [
      {
        label: "Fill IS / IS-NOT",
        note: "Observed facts only across four dimensions.",
      },
      {
        label: "Rule out traps",
        note: "Confounder, reverse causation, selection bias.",
      },
      {
        label: "Run one intervention",
        note: "Or mark correlational / unproven.",
      },
    ],
    example: {
      cmd: "/hope:isolate",
      input:
        "Conversions dipped right after we shortened the signup form; did the new form break signup?",
      did: "Separates the timing coincidence from mobile-only errors and checks selection before blaming the form.",
      out: [
        {
          key: "IS / IS-NOT",
          items: [
            "Affected: iOS Safari submissions since 10:14 UTC",
            "Unaffected: desktop browsers and Android",
          ],
        },
        {
          key: "Causal check",
          items: [
            "Ruled out form length alone (desktop stayed flat); test toggling the Safari autofill attribute on one slice",
          ],
        },
      ],
    },
  },
  "moves/judge": {
    steps: [
      {
        label: "Check it in place",
        note: "Runs code, traces limits.",
      },
      {
        label: "Commit to one verdict",
      },
      {
        label: "Cite what decides",
        note: "File lines, quotes, outputs.",
      },
    ],
    example: {
      cmd: "/hope:judge",
      input:
        "Do we actually need the powered USB Y-cable listed in notes/parts.md for the Raspberry Pi speaker?",
      did: "Checks nine boot logs and `player.py`, separates hot-plug over-current from steady draw, and commits with exact citations.",
      out: [
        "No: the Pi port powers the speaker fine when connected at boot, and the stuck audio comes from `player.py` never reopening a disconnected handle.",
        "`logs/boot-01..05.log`: zero under-voltage or disconnects across 5 cold boots with speaker attached.",
        "`player.py:84`: retry loop writes to stale stream fd after hot-plug reset.",
      ],
    },
  },
  "moves/fly": {
    steps: [
      {
        label: "Check the setup",
        note: "Parallel agents, shared log, live view.",
      },
      {
        label: "Launch in parallel",
        note: "All parts at once, unless you set a limit.",
      },
      {
        label: "Report progress",
        note: "One percentage line per turn; silence proves nothing.",
      },
      {
        label: "Pass on your changes",
        note: "Your exact words, logged, then sent to the parts they alter.",
      },
      {
        label: "You check the result",
        calls: ["brief"],
        note: "After the merge.",
        you: true,
      },
    ],
    example: {
      cmd: "/hope:fly",
      input:
        "Rebuild the checkout page: split billing address, add promo-code validation, and update the mobile receipt print styles; keep payment token code untouched.",
      did: "Logs the destination, splits 3 worktrees for concurrent agents, starts the preview, and merges all parts before review.",
      out: [
        "Merged preview URL.",
        "Detail-by-detail table: billing split, promo validation, mobile print layout.",
        "You verify each before the flight is marked landed.",
      ],
    },
  },
  "moves/hammock": {
    steps: [
      { label: "Frame problem and prior art", calls: ["freeze"] },
      { label: "Compare 2+ designs", calls: ["draft", "dissolve"] },
      { label: "Machine-verify build", calls: ["goodhart"], note: "Gates, bisect, checks in code." },
      { label: "Keep shape owned and stress-test", calls: ["judge", "premortem"] },
    ],
    example: {
      cmd: "/hope:hammock",
      input: "Solve cross-team conflicts on logged-out pages without adding approvals.",
      did: "Would route through only the moves that fit, keeping framing and shape human-held while machines verify checks and gates.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
};
