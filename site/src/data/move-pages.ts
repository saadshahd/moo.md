/** The "How it works" and "Example" sections of each move page, keyed by doc id. */

export type Step = {
  /** At most four words. */
  label: string;
  /** A few words the label and chips leave out; `code` and **bold** spans allowed. */
  note?: string;
  /** Slugs of the moves this step runs. */
  calls?: string[];
  /** The step waits on you. */
  you?: true;
};

export type Example = {
  /** The typed command, when the case starts with one. */
  cmd?: string;
  /** What you typed after the command, or the case the move ran on. */
  input: string;
  /** What the move did. */
  did: string;
  /** Named fields of a structured result, or lines of a plain one. */
  out: { key: string; items: string[] }[] | string[];
};

export type MovePage = { steps: Step[]; example: Example };

export const MOVE_PAGES: Record<string, MovePage> = {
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
        label: "Mark each piece",
        note: "Verified or not.",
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
  "hold/learn": {
    steps: [
      {
        label: "Find what's missing",
        note: "And who needs it.",
      },
      {
        label: "Pick the moves",
        note: "Read, drive, predict.",
      },
      {
        label: "New case on a miss",
      },
      {
        label: "You say it back",
        note: "Or report a pass.",
        you: true,
      },
    ],
    example: {
      cmd: "/hold:learn",
      input:
        "Walk me through commit 96d04268 before I accept it — I didn't write it.",
      did: "Shows the world around the commit, its goal on toy data, then each idea in order, with a prediction before each step and a say-back at the end.",
      out: [
        "Opens one page, kept outside the repo.",
        "A takeaway for your team goes to `/land` instead.",
        "A typo fix gets one plain line, no page.",
      ],
    },
  },
  "hold/read-around": {
    steps: [
      {
        label: "Place what you know",
        note: "3 to 5 questions.",
        you: true,
      },
      {
        label: "Show the world",
        note: "Marked skippable.",
      },
      {
        label: "Then the slice",
        note: "Only what the thing touches.",
      },
    ],
    example: {
      input:
        "Commit 96d04268 of moo.md: a second model reads each message and advises the agent.",
      did: "Explains how a hook acts when you submit a message, marked skippable, then shows only the hook lists and the type the commit edits.",
      out: [
        "Background (skip it if you know how hope's hooks run)",
        "The slice this commit touches",
      ],
    },
  },
  "hold/intuition-first": {
    steps: [
      {
        label: "Goal and core idea",
        note: "One sentence each.",
      },
      {
        label: "Toy data",
        note: "A few rows, one edge case.",
      },
      {
        label: "Named diagrams",
        note: "The first shows what fails.",
      },
    ],
    example: {
      input:
        "Commit 96d04268 of moo.md: a second model reads each message and advises the agent.",
      did: "Runs five toy messages, from “fix the login bug” to one whose answer comes too late, through four named diagrams.",
      out: [
        "Goal: keep the agent aimed at what you want as your request grows over several messages.",
        "Diagrams: Drift, Two gates, Standing advice, Late reply.",
      ],
    },
  },
  "hold/conceptual-order": {
    steps: [
      {
        label: "List the ideas",
      },
      {
        label: "Order by need",
      },
      {
        label: "One part per idea",
        note: "Quotes the thing.",
      },
    ],
    example: {
      input:
        "Commit 96d04268 of moo.md: a second model reads each message and advises the agent.",
      did: "Splits the commit into ten ideas, each quoting its lines, from the off switch to how Codex makes the call.",
      out: [
        "The version bump, renamed imports and tests share one closing line.",
        "“The reason for being off by default is not recorded.”",
      ],
    },
  },
  "hold/show-hidden-state": {
    steps: [
      {
        label: "List hidden values",
      },
      {
        label: "One effect per step",
      },
      {
        label: "You move through steps",
        you: true,
      },
      {
        label: "Name what's approximate",
      },
    ],
    example: {
      input:
        "Commit 96d04268 of moo.md: a second model reads each message and advises the agent.",
      did: "Runs the commit's own code in a page and shows three kept values at each step: the messages, the standing advice and the failures already shown.",
      out: [
        "A late answer adds nothing to your message, and the old advice stands.",
        "The model's answers and the timeout are labeled as stand-ins.",
      ],
    },
  },
  "hold/learner-drives": {
    steps: [
      {
        label: "Pick the world",
        note: "Stepper, sliders, objects.",
      },
      {
        label: "One behavior",
        note: "A few steps from a surprise.",
      },
      {
        label: "You fire each step",
        you: true,
      },
    ],
    example: {
      input:
        "Commit 96d04268 of moo.md: a second model reads each message and advises the agent.",
      did: "Builds a page where you pick the next message, say what it will do, then send it.",
      out: [
        "Two sends reach the surprise: a request times out, then “ok, go ahead” makes no model call, so the request is never advised on.",
      ],
    },
  },
  "hold/commit-then-reveal": {
    steps: [
      {
        label: "You commit first",
        you: true,
      },
      {
        label: "Then see why",
        note: "Feedback per option.",
      },
      {
        label: "No score",
      },
    ],
    example: {
      input:
        "Commit 96d04268 of moo.md: a second model reads each message and advises the agent.",
      did: "Writes six questions on cases the page never works through, with a reason for every option, hidden until you answer.",
      out: [
        "“You reply to the agent with `no, go ahead`. What happens?”",
        "Two AI readers without the page got three of six right; one with it got all six.",
      ],
    },
  },
  "hold/fix-what-misled": {
    steps: [
      {
        label: "Quote what misled",
      },
      {
        label: "Name the cause",
        note: "A gap, a wrong part, or too clever.",
      },
      {
        label: "Rewrite that part",
      },
      {
        label: "You try a new case",
        you: true,
      },
    ],
    example: {
      input:
        "A reader said that on Codex the second model gets “none” for finished work. It gets a pointer to the agent's last reply.",
      did: "Quotes “Codex passes `files: []`” as a gap: the page never said what an empty list turns into. Adds that, then asks about a file changed by a shell command.",
      out: [
        "The page now says when the section reads `none`: only before any earlier message.",
      ],
    },
  },
  "hold/held-check": {
    steps: [
      {
        label: "You say it back",
        you: true,
      },
      {
        label: "Match to the source",
      },
      {
        label: "Held or not yet",
      },
    ],
    example: {
      input:
        "“It re-sends the old advice with every message so the agent never forgets it. Let's move on, I'll merge it.”",
      did: "Checks the say-back against the commit and quotes the line that decides it, without giving the answer away.",
      out: [
        "Not yet — what the planner decides on each message, and what it returns when nothing changed. Look in `core/planner.ts`, then say it back again before you merge.",
      ],
    },
  },
  "hold/land": {
    steps: [
      {
        label: "You set the takeaway",
        note: "And the audience.",
        you: true,
      },
      {
        label: "Open on a question",
        note: "Or a surprising number.",
      },
      {
        label: "Let pictures carry it",
        note: "No bullet lists.",
      },
      {
        label: "Step through by hand",
        note: "One HTML deck.",
      },
    ],
    example: {
      cmd: "/hold:land",
      input:
        "Build a 5-slide deck for leadership showing why doubling our cache memory won't speed up checkout.",
      did: "Confirms the executive audience and single takeaway, then steps through a 10×10 request grid showing uncached checkout calls.",
      out: [
        "Opens `/tmp/2026-12-09-cache-misconception.html`.",
        "5 stepped visual slides, zero bullet lists.",
        "You advance them by hand in the meeting.",
      ],
    },
  },
  "hunch/fly": {
    steps: [
      {
        label: "Check the setup",
        note: "Parallel agents, shared log, live view.",
      },
      {
        label: "Launch in parallel",
      },
      {
        label: "Wait quietly",
        note: "Silence proves nothing.",
      },
      {
        label: "You check the result",
        note: "After the merge.",
        you: true,
      },
    ],
    example: {
      cmd: "/hunch:fly",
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
  "hunch/pin": {
    steps: [
      {
        label: "Read the newest card",
        calls: ["draft"],
      },
      {
        label: "Keep only needed facts",
      },
      {
        label: "Copy word for word",
        note: "Nothing added.",
      },
    ],
    example: {
      input:
        "Parent session is about to spawn a builder subagent to implement the webhook retry worker after settling two facts in the session card.",
      did: "Picks the two retry-relevant card facts, skips unrelated UI facts, and appends them verbatim to the prompt.",
      out: [
        {
          key: "Pinned",
          items: [
            'Retry worker runs in a single process; per-key DB rows lost to in-process coalescing, based on "one process only".',
            "Vendor does not resend after a 500; failed batches must persist to `dead_letter_webhooks`.",
          ],
        },
        {
          key: "Draft",
          items: ["`docs/drafts/webhook-retry-spec.md`"],
        },
      ],
    },
  },
  "hunch/smooth": {
    steps: [
      {
        label: "Scan the window",
        note: "Transcripts, reverts, reviews.",
      },
      {
        label: "Fix the top repeat",
        note: "On its own branch.",
      },
      {
        label: "You merge or delete",
        you: true,
      },
    ],
    example: {
      cmd: "/hunch:smooth",
      input: "week",
      did: "Scans 7 days of transcripts and reverts; finds agents hit the missing `DATABASE_URL` error 11 times.",
      out: [
        "Creates branch `smooth/2026-12-09`.",
        "Adds a two-line `## Testing` note to `CLAUDE.md` with the exact test command.",
        "Leaves `main` untouched for you to keep or drop.",
      ],
    },
  },
  "hunch/raise": {
    steps: [
      {
        label: "Find the cause",
        note: "Often an example agents copy.",
      },
      {
        label: "Climb the ladder",
        note: "Code, check, skill, CLAUDE.md.",
      },
      {
        label: "Say why not higher",
      },
    ],
    example: {
      input:
        "Add to CLAUDE.md: never import from src/legacy/http.ts, use src/net/client.ts.",
      did: "Would delete the legacy module's last callers or add a lint rule banning the import, and write no CLAUDE.md line.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
  "hunch/ablate": {
    steps: [
      {
        label: "Name the rule",
        note: "And the mistake it stops.",
      },
      {
        label: "Tasks from history",
        note: "Plus ones it must not touch.",
      },
      {
        label: "Run with and without",
        note: "Five runs or more per arm.",
      },
      {
        label: "Delete, raise or keep",
      },
    ],
    example: {
      input: "The anti-pattern lines in this repo's CLAUDE.md.",
      did: "Would run real tasks with and without each line, and delete any whose absence changes no pass rate.",
      out: ["No result recorded: this skill has not been run on those lines."],
    },
  },
  "hunch/rival": {
    steps: [
      { label: "Say what it gets done" },
      { label: "Pick one real task", note: "With an outside source of truth." },
      { label: "Build the cheapest rival", note: "By another route." },
      { label: "Run both, item by item" },
      { label: "Replace, borrow or keep" },
    ],
    example: {
      input:
        "An app that runs many agents, on one question: which agents need me now?",
      did: "Built a short script that reads the running programs instead of the app's own record, and ran both.",
      out: [
        "The script raised two false alarms about waiting questions.",
        "It listed nine idle agents still running that the app no longer had on record.",
      ],
    },
  },
  "hunch/statechart": {
    steps: [
      {
        label: "Tie actions to code",
      },
      {
        label: "Write plain-word rules",
      },
      {
        label: "Check every event order",
      },
      {
        label: "Prove it can fail",
        note: "Plants a break, then reverts.",
      },
      {
        label: "Replay each bug path",
        note: "Against real code.",
      },
    ],
    example: {
      cmd: "/hunch:statechart",
      input:
        "Check our checkout retry and refund flow in src/billing/charge.ts for any event order that can refund twice.",
      did: "Models checkout actions in `SPEC.tla` with `NoDoubleRefund`, runs `everystate` via `view.ts`, and replays the counterexample.",
      out: [
        {
          key: "Chart",
          items: ["Mermaid `chart.mmd`"],
        },
        {
          key: "Bug path",
          items: [
            "Charge times out",
            "Operator clicks refund",
            "Delayed webhook arrives as settled",
            "Second refund executes",
          ],
        },
        {
          key: "Check",
          items: ["A failing unit test reproduces those exact 4 calls"],
        },
      ],
    },
  },
  "sound/setup": {
    steps: [
      {
        label: "Read the real code",
      },
      {
        label: "Back every rule",
        note: "Installs only what code proves.",
        calls: ["judge"],
      },
      {
        label: "You approve",
        note: "Rules, checks and hooks.",
        you: true,
      },
      {
        label: "Install the files",
        note: "Rolls back if lint breaks.",
      },
    ],
    example: {
      cmd: "/sound:setup",
      input:
        "(run inside a Next.js + Drizzle + Stripe webhook monorepo using oxlint and lefthook)",
      did: "Verifies active surfaces at source use sites, proposes cited rules with skip reasons, dry-runs checks, and asks confirmation.",
      out: [
        "Plain rule files in `.claude/sound/`.",
        "Generated `.claude/sound/plugin.mjs` wired into oxlint, baseline lint passing.",
        "Confirmed pre-commit gates added to `lefthook.yml`.",
      ],
    },
  },
  "sound/prime": {
    steps: [
      {
        label: "Skim the topics",
      },
      {
        label: "Load matching rules",
        note: "Before writing code.",
      },
      {
        label: "Recheck on new ground",
      },
      {
        label: "Settle clashes",
        note: "Correctness beats style.",
      },
    ],
    example: {
      cmd: "/sound:prime",
      input:
        "About to add an incoming Stripe dispute webhook handler in src/webhooks/stripe.ts.",
      did: "Browses `.claude/sound/`, skips UI topics, and loads boundary, parsing, and timeout rules before writing code.",
      out: [
        "Handler parses the raw webhook payload into a typed domain object at entry.",
        "Records the dispute as an immutable fact.",
        "Sets explicit timeouts on follow-up API calls.",
        "Avoids a fixup review round.",
      ],
    },
  },
  "sound/review": {
    steps: [
      {
        label: "Pick the scope",
        note: "Staged diff by default.",
      },
      {
        label: "Run the linters",
      },
      {
        label: "Apply each rule literally",
        calls: ["judge"],
      },
      {
        label: "Find sibling bugs",
      },
      {
        label: "Rank the findings",
        note: "Or say clean.",
      },
    ],
    example: {
      cmd: "/sound:review",
      input: "main..HEAD",
      did: "Runs mechanical hits first, checks touched files against prose rules, hunts sibling null-guard bugs, and ranks findings.",
      out: [
        "`src/api/checkout.ts:44` parse-dont-validate-at-every-untyped-boundary: `req.body` cast with `as`",
        "`src/api/refund.ts:29` same fault as `src/api/checkout.ts:61`: missing currency guard",
        "`src/billing/calc.ts:18` external-call-timeout: `fetch()` call without `AbortSignal.timeout`",
      ],
    },
  },
  "sound/find": {
    steps: [
      {
        label: "Note your first guess",
      },
      {
        label: "Search live sources",
        note: "Read-only.",
      },
      {
        label: "Gate each candidate",
        note: "License, tests, advisories.",
      },
      {
        label: "Rank up to three",
        note: "By work removed.",
      },
    ],
    example: {
      cmd: "/sound:find",
      input:
        "Need a fast CLI to verify all internal and external links in our built static HTML directory.",
      did: "Logs memory pick (`broken-link-checker`), checks live registries and advisories, rejects unverified candidates, and ranks top picks.",
      out: [
        {
          key: "Memory pick",
          items: ["`broken-link-checker`", "Rejected: archived, stale deps"],
        },
        {
          key: "Top pick",
          items: [
            "`lycheeverse/lychee`",
            "Checks local HTML offline or online",
            "JSON exit codes",
            "Apache-2.0/MIT",
            "Signed releases",
            "0 advisories",
            "Live URLs cited",
          ],
        },
      ],
    },
  },
  "sound/stack": {
    steps: [
      {
        label: "Find manual steps",
      },
      {
        label: "Find a tool each",
        note: "In parallel.",
        calls: ["find"],
      },
      {
        label: "Write one line each",
        note: "Into CLAUDE.md; evidence stays in chat.",
        calls: ["find"],
      },
    ],
    example: {
      cmd: "/sound:stack",
      input:
        "(run in a static docs repo whose README lists manual link checks, image crushing, and changelog drafting)",
      did: "Keeps release-note approval human, runs `find` in parallel for link checks and image crushing, and updates `CLAUDE.md`.",
      out: [
        "Full install commands, provenance checks, and rejected tools printed in chat for review.",
      ],
    },
  },
  "structure/say": {
    steps: [
      {
        label: "Find the point",
        note: "And the shape.",
      },
      {
        label: "Split fact from story",
      },
      {
        label: "Show where it slipped",
      },
      {
        label: "Hand back sentences",
        note: "Ending on one ask.",
      },
      {
        label: "You say it",
        note: "They say it back.",
        you: true,
      },
    ],
    example: {
      input:
        'Founding session, 2026-12-11: three takes. The first, alone and calm, was clear and in order, but opened with "it\'s very straightforward", stopped early and rushed past the hard part.',
      did: "Hands back the fixes as full sentences, not as notes.",
      out: [
        "Fixes handed back as sentences came back as sentences.",
        "Fixes handed back as notes came back as fragments read aloud.",
        "Seen once.",
      ],
    },
  },
  "structure/sketch": {
    steps: [
      {
        label: "Write the point",
        note: "One sentence may be enough.",
      },
      {
        label: "Draw by the rules",
        note: "One colour, on the point.",
      },
      {
        label: "Draw three layouts",
      },
      {
        label: "Keep the clearest one",
        note: "A fresh reader restates each.",
      },
    ],
    example: {
      input:
        'Founding session, 2026-12-12: the user\'s own real cases. The first drawings put sentences in boxes, and the user read them as "blocks of text".',
      did: "Replaces boxed sentences with hand-placed drawings whose labels are four words or fewer.",
      out: [
        "Run on three cases; two were drawn before, so not fully cold.",
        "One drew once and missed: it drew its own point (the cache), not the user's (the five-part plan).",
        "The other two ended as one sentence each.",
      ],
    },
  },
  "craft/make": {
    steps: [
      {
        label: "You settle the piece",
        note: "When the brief is thin.",
        calls: ["intent"],
        you: true,
      },
      {
        label: "Run skills on cue",
        note: "Brief to delivery.",
      },
    ],
    example: {
      input:
        "The session's order named the 84-second moo.md video for X, on why to use moo.md and how to start.",
      did: "Names the piece and lays out its stages from brief to delivery, naming for each skill its stage and the condition that calls it.",
      out: [
        "`make` planned the piece; every media skill that ran came through its plan: 15 skills, 16 runs, the shared clock twice, for picture and for sound.",
        "It loaded each stage's skills together, three or two in the same second.",
        "Checks held on 13 runs; the preview steps and the layer bands were still open at export.",
      ],
    },
  },
  "craft/split-reference": {
    steps: [
      {
        label: "Tag parts by role",
        note: "Never by source.",
      },
      {
        label: "One reference per role",
        note: "Noise dropped.",
      },
      {
        label: "Build from the brief",
        note: "Numbers only where needed.",
      },
      {
        label: "Measure with tools",
        note: "≈ marks eye guesses.",
      },
      {
        label: "Fits no other brief",
      },
    ],
    example: {
      input: "The references for the 84-second moo.md video for X.",
      did: "Would tag each reference part by role (Set, Measure, Signature, Layout, Noise), assign each role the piece takes to one reference, and drop the noise.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/vary-slots": {
    steps: [
      {
        label: "Thesis and invariants",
        note: "Break one, new style.",
      },
      {
        label: "Write the house",
        note: "One file the owner edits.",
      },
      {
        label: "List the slots",
        note: "Each with its question.",
      },
      {
        label: "Log each piece",
      },
      {
        label: "Fill slots fresh",
        note: "Unused in the last N.",
      },
    ],
    example: {
      input: "A weekly series of talking-head reels in one style.",
      did: "Would write the style's thesis, invariants and house file, list its slots with their questions, and fill each slot for this week's reel with a filler the last N reels did not use.",
      out: [
        "No result recorded; this skill has not run on a piece yet.",
      ],
    },
  },
  "craft/beat-budget": {
    steps: [
      {
        label: "Lay out timed beats",
      },
      {
        label: "Hook first, end moving",
      },
      {
        label: "Wind up, then pause",
      },
      {
        label: "Mark one moment",
        note: "A stop or a silence.",
      },
      {
        label: "Cap and count",
        note: "Events per stretch.",
      },
    ],
    example: {
      input:
        "The events of the 84-second moo.md video for X, laid out against its length.",
      did: "Would lay out the events across 84 s as timed beats, open on the hook, set a floor and caps, and mark one moment.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/name-moves": {
    steps: [
      {
        label: "Write the set first",
        note: "Name, change, when; the owner's words.",
      },
      {
        label: "Settings are parameters",
      },
      {
        label: "Combine before adding",
      },
      {
        label: "Build from the set",
        note: "The owner can explain each step.",
      },
    ],
    example: {
      input:
        "The shots, cuts and sections of the 84-second moo.md video for X.",
      did: "Would write the move set where the owner reads it, each with its name, change and when, then name one move in each shot, cut or section.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/lock-anchor": {
    steps: [
      {
        label: "Pick the anchor",
        note: "The output that constrains most.",
      },
      {
        label: "Make it first",
      },
      {
        label: "Derive the rest",
        note: "Never a fresh description.",
      },
      {
        label: "Check against it",
        note: "Nothing contradicts it.",
      },
    ],
    example: {
      input:
        "The outputs of the 84-second moo.md video for X that must agree with each other.",
      did: "Would list those outputs, pick the one that constrains the most others, settle it first, and make each other output from it.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/code-owns-exact": {
    steps: [
      {
        label: "List the exact parts",
        note: "Text, digits, sizes, timing.",
      },
      {
        label: "Source each claim",
        note: "No source, cut it.",
      },
      {
        label: "Make them in code",
      },
      {
        label: "Model makes the look",
      },
      {
        label: "Lay exact over look",
      },
      {
        label: "Zoom and rerun",
        note: "Both match the source.",
      },
    ],
    example: {
      input:
        "The 84-second moo.md video for X: picture from fframes, 3D from sculta, sound from earshot.",
      did: "Would list the job's exact parts, make each in code that gives the same result every run, and give a generative model only form, texture and feel.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/ban-fakes": {
    steps: [
      {
        label: "Name the stand-ins",
        note: "Overlays, repeats, placeholders.",
      },
      {
        label: "Pair stand-ins with fixes",
      },
      {
        label: "Keep effects off",
        note: "Unless asked.",
      },
      {
        label: "Check at full size",
      },
    ],
    example: {
      input:
        "The light in the 84-second moo.md video for X, with 3D made in sculta.",
      did: "Lists the cheap stand-ins for light, such as a grade laid over it, bans them, and builds the light from its cause.",
      out: [
        "This skill set the light in the piece.",
        "Building the light from its causes did not run.",
        "No check result is recorded for this run.",
      ],
    },
  },
  "craft/one-clock": {
    steps: [
      {
        label: "Pick one clock",
        note: "Time t or frame n.",
      },
      {
        label: "Drive everything from it",
        note: "No timers or wall clock.",
      },
      {
        label: "Seed randomness from it",
      },
      {
        label: "Cut on named times",
      },
      {
        label: "Render twice, compare",
        note: "Bytes match.",
      },
    ],
    example: {
      input:
        "The 84-second moo.md video for X: picture from fframes, sound from earshot.",
      did: "Names one time value, writes each part as a function of it alone, and puts each cut and cue on a time the clock names.",
      out: [
        "This skill ran twice in the piece, once for picture and once for sound.",
        "No check result is recorded for either run.",
      ],
    },
  },
  "craft/cause-each-cut": {
    steps: [
      {
        label: "Give cuts a reason",
      },
      {
        label: "Change something felt",
        note: "Scale, angle, density.",
      },
      {
        label: "Keep the momentum",
      },
      {
        label: "Hide the unreasoned ones",
      },
      {
        label: "Reset what changed",
      },
    ],
    example: {
      input: "The joins between the beats of the 84-second moo.md video for X.",
      did: "Would state each join's reason in one line, change something the viewer can sense, carry momentum across it, and return each changed part to rest.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/build-from-causes": {
    steps: [
      {
        label: "Name the causes",
        note: "Light, scale, material, space.",
      },
      {
        label: "Strip contradictions",
      },
      {
        label: "Build cues from causes",
        note: "Each transform once, in order.",
      },
      {
        label: "Effects only when needed",
      },
      {
        label: "Turn off each cause",
        note: "Only its cues change.",
      },
    ],
    example: {
      input: "The light on the 3D in the 84-second moo.md video for X.",
      did: "Would name the light sources and materials as causes, strip what contradicts them, and derive each shadow from the light that casts it.",
      out: [
        "This skill did not run in the piece; banning the fakes set the light.",
        "Its check would turn off one cause at a time and expect only that cause's cues to change.",
      ],
    },
  },
  "craft/detail-where-seen": {
    steps: [
      {
        label: "Measure the closest view",
        note: "Pixels, seconds, loudness.",
      },
      {
        label: "Spend detail by size",
        note: "Cheap stand-ins below the line.",
      },
      {
        label: "Fade detail with size",
      },
      {
        label: "Place detail where used",
      },
      {
        label: "Check nothing shimmers",
      },
    ],
    example: {
      input: "The parts of the 84-second moo.md video for X.",
      did: "Would find each part's closest approach, measure what it gets there, and give parts at or below the threshold a cheap stand-in. The piece sets the threshold.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/own-band": {
    steps: [
      {
        label: "Give layers own bands",
        note: "Frequency, depth, brightness.",
      },
      {
        label: "Name the lead",
        note: "The others yield.",
      },
      {
        label: "Cut outside the band",
      },
      {
        label: "Bend peaks, never clip",
      },
      {
        label: "Solo each, then all",
      },
    ],
    example: {
      input:
        "The layers sharing the space in the 84-second moo.md video for X.",
      did: "Lists the layers, gives each its own band, names the dominant layer at each moment, and lets the others yield while it plays.",
      out: [
        "This skill ran in the piece.",
        "Its check was still open at export.",
      ],
    },
  },
  "craft/preview-ladder": {
    steps: [
      {
        label: "Order the previews",
        note: "Sketch up to full render.",
      },
      {
        label: "Make the cheapest one",
        note: "That answers the question.",
      },
      {
        label: "You approve each rung",
        you: true,
      },
      {
        label: "Cancel stale renders",
      },
    ],
    example: {
      input: "The full render of the 84-second moo.md video for X.",
      did: "Lays out the rungs from sketch to full render, makes the cheapest rung that shows the open question, and climbs only after the owner approves it.",
      out: [
        "This skill ran in the piece.",
        "Its check was still open at export.",
      ],
    },
  },
  "craft/inspect-off-default": {
    steps: [
      {
        label: "Play it for real",
        note: "At speed, on the target screen.",
      },
      {
        label: "Stop and stretch it",
        note: "Mid-change, at the extremes.",
      },
      {
        label: "Strip what forgives",
        note: "Solo, no blur, lowest quality.",
      },
      {
        label: "Log each defect's view",
        note: "Compares stages side by side.",
      },
    ],
    example: {
      input: "The 84-second moo.md video for X.",
      did: "Would view it in motion at speed, stop it mid-change, push it to extremes, solo each layer, turn off what forgives, and drop to the lowest readable quality.",
      out: [
        "No result recorded; the field notes name none for this skill in the piece.",
      ],
    },
  },
  "craft/critique-rounds": {
    steps: [
      {
        label: "Look at the whole",
        note: "Wide, close, moving.",
      },
      {
        label: "Fix the worst three",
      },
      {
        label: "Build what's missing",
        note: "After two failed tries.",
      },
      {
        label: "You call it done",
        note: "When nothing blocks shipping.",
        you: true,
      },
    ],
    example: {
      input: "The 84-second moo.md video for X.",
      did: "Would look at the whole wide, then close, then in motion, name the worst three problems, and fix only those in the round.",
      out: [
        "The skill did not run in the piece.",
        "Its check would list each round's three problems and fixes, and the last round none that block shipping.",
      ],
    },
  },
  "craft/find-causes": {
    steps: [
      {
        label: "Sort the note",
        note: "A dial or an edit.",
      },
      {
        label: "List possible causes",
        note: "3 to 8 of them.",
      },
      {
        label: "Inspect each one",
        note: "Found, absent or unread.",
      },
      {
        label: "Rank by fit",
      },
      {
        label: "Fix the top cause",
        note: "The next one if it persists.",
      },
    ],
    example: {
      input:
        "The owner's reaction to the 84-second moo.md video for X, which the notes call vague.",
      did: "Would sort the note as a dial or an edit, list 3 to 8 candidate mechanisms in the medium's terms, inspect each, and rank the found ones.",
      out: [
        "The skill did not run in the piece.",
        "The vague reaction went to `consult` and `deepen`, which the owner named.",
      ],
    },
  },
  "craft/measure-delivered": {
    steps: [
      {
        label: "List the plan's numbers",
        note: "Length, rate, loudness.",
      },
      {
        label: "Measure the file",
        note: "Never its name or log.",
      },
      {
        label: "Check the seams",
        note: "Cuts, ends, loudest moment.",
      },
      {
        label: "Mark what's unmeasured",
      },
    ],
    example: {
      input: "The 84-second moo.md video for X, exported for delivery to X.",
      did: "Measures the plan's numbers on the delivered file with a tool that reads the file, and marks any number it could not measure as not verified.",
      out: [
        "This skill held against X's limits.",
        "Color tags could not be read, so they stay not verified.",
      ],
    },
  },
  "design/gate-motion": {
    steps: [
      {
        label: "List what animates",
        note: "And how often.",
      },
      {
        label: "Set the line",
        note: "From the work, never a default.",
      },
      {
        label: "Cut motion above it",
        note: "And on keyboard actions.",
      },
      {
        label: "Name each motion's purpose",
        note: "Or cut it.",
      },
      {
        label: "Animate the rare half",
      },
    ],
    example: {
      input:
        "The animated transitions in the site/ navigation menu and its page transitions.",
      did: "Would list each interaction, set the frequency line for this site's readers, drop motion above it, and write one purpose sentence per motion kept.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/step-motion": {
    steps: [
      {
        label: "Pick one interaction",
      },
      {
        label: "Record frame by frame",
      },
      {
        label: "Interrupt it",
        note: "Early and late.",
      },
      {
        label: "Find the bad frame",
        note: "The first one, and its cause.",
      },
      {
        label: "Fix and replay",
      },
    ],
    example: {
      input:
        "Any animated open or close on a surface of the site/ pages, such as a disclosure or menu.",
      did: "Would record the open and close, interrupt each early and late, name the first frame that jumps, and replay after the fix.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/decide-states": {
    steps: [
      {
        label: "List the states",
        note: "Empty, failed, one, many.",
      },
      {
        label: "You rule on each",
        note: "Applies, not, or open.",
        you: true,
      },
      {
        label: "Feed worst-case data",
        note: "Through the real data path.",
      },
      {
        label: "Render each state",
      },
      {
        label: "Word failures plainly",
        note: "What failed, what to do.",
      },
    ],
    example: {
      input:
        "The install-step copy button in site/src/components/Copy.astro: its copied, failed and long-command cases.",
      did: "Would list its states, build a command longer than any step now holds, send it through the same props, and render each state.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/judge-at-size": {
    steps: [
      {
        label: "Name where it's used",
        note: "Size, background, neighbours.",
      },
      {
        label: "Render as shipped",
      },
      {
        label: "Measure against neighbours",
      },
      {
        label: "Read it unlabeled",
      },
      {
        label: "Fix and remeasure",
      },
    ],
    example: {
      input:
        "The moo mark in the site's top bar, site/src/components/Mark.astro.",
      did: "Would render it at the top bar's pixel size on both themes, measure stroke and contrast there, and compare with the neighbouring links.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/picture-goal": {
    steps: [
      { label: "Capture today's screen" },
      { label: "Fix what must not move" },
      { label: "Change a copy", note: "Real words and data." },
      { label: "Number each difference" },
      { label: "Trace each to its cause" },
    ],
    example: {
      input:
        "The hero of the moo.md site, `site/src/components/HeroCanvas.astro`, as rendered at desktop width.",
      did: "Redrew the picture on a copy of the live page so that it stops at one real choice, and set it beside today's.",
      out: [
        "Six numbered gaps, each traced to its lines.",
        "The largest: the headline promises a choice and the picture shows none.",
      ],
    },
  },
  "design/test-sameness": {
    steps: [
      {
        label: "Name the product",
      },
      {
        label: "Swap and strip it",
        note: "Another brand; plain blocks.",
      },
      {
        label: "Find the backing fact",
        calls: ["judge"],
      },
      {
        label: "Replace from facts",
      },
      {
        label: "Test again",
      },
    ],
    example: {
      input:
        "The hero of the moo.md site, `site/src/components/HeroCanvas.astro`, as rendered at desktop width.",
      did: 'Would name the product, swap in another tool\'s name and logo, reduce the hero to its outline, and list each part with a product fact or "generic".',
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/cut-until-break": {
    steps: [
      {
        label: "List tasks and items",
      },
      {
        label: "Hide one item",
      },
      {
        label: "Walk the tasks",
      },
      {
        label: "Cut or keep it",
        note: "Kept items name their task.",
      },
      {
        label: "Cut all, recheck",
      },
    ],
    example: {
      input:
        'The install steps of the moo.md site, `site/src/components/InstallSteps.astro`, with the task "copy the command and run it".',
      did: "Would list the install block's elements, cover each in turn, and keep only those whose removal stops someone copying the command and running it.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/cite-evidence": {
    steps: [
      {
        label: "Capture at real size",
      },
      {
        label: "Measure each fault",
        note: "Where, how much, why.",
        calls: ["judge"],
      },
      {
        label: "Set aside taste calls",
        note: 'Under "Left out".',
      },
      {
        label: "List what wasn't seen",
      },
    ],
    example: {
      input:
        "A review of the skills index, `site/src/components/ReferenceIndex.astro`, rendered at a phone width.",
      did: 'Would capture the index at phone width, write each fault as location, measured value and reason, and move taste-only remarks to "Left out".',
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/fix-in-order": {
    steps: [
      {
        label: "List the fault kinds",
      },
      {
        label: "Order them",
        note: "The one that changes the rest first.",
      },
      {
        label: "Fix one kind everywhere",
        note: "One change at a time.",
      },
      {
        label: "Remeasure",
        note: "Next kind only when it holds.",
      },
      {
        label: "Check nothing slipped",
      },
    ],
    example: {
      input:
        "A repair of the skills index, `site/src/components/ReferenceIndex.astro`, with spacing and contrast faults both present.",
      did: "Would list the faults, put first the repair that changes how the others read, fix it across the whole index, re-measure, then take the next.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/explore-one-axis": {
    steps: [
      {
        label: "Pick one axis",
        note: "Lock the rest.",
      },
      {
        label: "One card per variant",
      },
      {
        label: "Generate apart",
      },
      {
        label: "Check they differ",
        note: "A blind reader describes each.",
      },
      {
        label: "You pick the winner",
        note: "And the worst.",
        you: true,
      },
      {
        label: "Lock the winner",
        note: "The next axis next round.",
      },
    ],
    example: {
      input:
        "The hero canvas of the site, site/src/components/HeroCanvas.astro, with its layout still open.",
      did: "Would fix the copy and theme, vary only layout across separate contexts, and ask which layout wins and which is worst.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/read-host-system": {
    steps: [
      {
        label: "Name the host set",
      },
      {
        label: "Sample its members",
      },
      {
        label: "Write down its values",
      },
      {
        label: "Read its history",
      },
      {
        label: "Bind by role",
      },
      {
        label: "List drift and holes",
      },
    ],
    example: {
      input:
        "The colour values that a new component of the moo.md site would add to site/src/styles/identity.css.",
      did: "Would sample the file's existing colour values, check its history for a migration, bind each new value to an existing variable's role, and list drift before touching it.",
      out: ["No result recorded: this skill has not been run on that file."],
    },
  },
  "design/ratchet-count": {
    steps: [
      {
        label: "Pick one fault",
        note: "And how code finds it.",
      },
      {
        label: "Count per area",
      },
      {
        label: "Freeze the counts",
      },
      {
        label: "Add the check",
        note: "Fails above the count.",
      },
      {
        label: "Lower on each fix",
        note: "Raise only with a reason.",
      },
    ],
    example: {
      input:
        "Hard-coded hex colours in the CSS files under site/src/styles, which sit beside var(--...) uses.",
      did: "Would count raw hex values per file, freeze those counts, and fail any change that adds one.",
      out: ["No result recorded: this skill has not been run on those files."],
    },
  },
  "design/design": {
    steps: [
      {
        label: "You pin down the brief",
        calls: ["intent"],
        you: true,
      },
      {
        label: "Read the host first",
      },
      {
        label: "States before styling",
        note: "Through to where the ask stops.",
      },
    ],
    example: {
      input:
        "A brief for a new settings screen in an app that already has a token file.",
      did: "Names the surface, then plans the host system read first, the states before styling, and a motion gate if any transition is proposed.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
  "design/fix-design": {
    steps: [
      {
        label: "Judge against your complaint",
        note: "Or the host's rules.",
      },
      {
        label: "Write findings",
        note: "Where, how much, why.",
      },
      {
        label: "Fix in order",
        note: "One kind at a time.",
      },
    ],
    example: {
      input:
        "A pricing page that reads cramped, with contrast and spacing both suspected.",
      did: "Writes each finding with a measure from the render, then repairs the kind that changes how the others read first.",
      out: ["No result recorded: the skill has not been run on this case."],
    },
  },
};
