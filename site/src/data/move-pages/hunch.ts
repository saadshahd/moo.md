import type { MovePage } from "../move-pages";

export const HUNCH_PAGES: Record<string, MovePage> = {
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
  "hunch/walk": {
    steps: [
      { label: "List the changes", note: "Over 400 lines, it asks for a part." },
      { label: "Order them by idea" },
      { label: "Tag each step", note: "Key change or Context." },
      { label: "Fill in the code", note: "A script copies it from the diff." },
      { label: "List what is left out" },
    ],
    example: {
      cmd: "/hunch:walk",
      input: "Walk me through f658f400.",
      did: "Writes two steps for a commit of five hunks, and the script fills in the code and both lists.",
      out: [
        {
          key: "Steps",
          items: [
            "1 · Key change: a changed ask gets a new plan",
            "2 · Context: compose plans again and keeps the finished work",
          ],
        },
        {
          key: "Not covered",
          items: ["Three `plugin.json` files: 16.1.1 → 16.1.2"],
        },
        { key: "Outdated", items: ["none"] },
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
  "hunch/problem": {
    steps: [
      { label: "Refuse the feature list", note: "Reframes to the underlying outcome." },
      { label: "Pin live facts", calls: ["freeze"] },
      { label: "Bound problem and unknowns" },
      { label: "Hand back peer-ready card" },
    ],
    example: {
      input:
        "Teams asked us to add a visual approval calendar for logged-out pages.",
      did: "Would reframe the calendar ask into who loses context during multi-team edits, separate facts from guesses, and list unknowns with owners.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
  "hunch/prior-art": {
    steps: [
      { label: "Gather primary sources" },
      { label: "Inspect deficits and tradeoffs" },
      { label: "Map connections" },
      { label: "List remaining unknowns" },
    ],
    example: {
      input: "How do other content systems handle multi-team page ownership?",
      did: "Would survey existing systems from primary sources, note what each solved and broke, and list questions still open.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
  "hunch/tradeoffs": {
    steps: [
      { label: "Require 2+ real options" },
      { label: "Show each in any clear shape", calls: ["draft", "sketch"] },
      { label: "Find internal problems", calls: ["dissolve", "consult"] },
      { label: "List resolving questions" },
    ],
    example: {
      input: "Compare ownership models for shared logged-out pages.",
      did: "Would lay out two or more distinct models with attributes, deficits, solved internal flaws, and open questions.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
  "hunch/concept-review": {
    steps: [
      { label: "Pack problem, options, shape" },
      { label: "Run cold readback", note: "Checks what a peer misreads." },
      { label: "Pressure-test weak choices", note: "Records defense or amends." },
      { label: "Hand back checked card" },
    ],
    example: {
      input: "Review our page-ownership design before writing code.",
      did: "Would build a two-minute pre-code card, run a cold reader check, and record defenses for any unexamined choice.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
  "hunch/stress-test": {
    steps: [
      { label: "Check problem fit", calls: ["judge"] },
      { label: "Test edge, sim, and perf cases" },
      { label: "Hunt new problems", calls: ["premortem"], note: "Also tests a simpler rival." },
      { label: "Hand back peer-ready verdict" },
    ],
    example: {
      input: "The new ownership rules pass CI — stress-test them before rollout.",
      did: "Would check whether the stated problem is solved, test worst and multi-team cases, and list newly introduced burdens.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
  "hunch/hammock": {
    steps: [
      { label: "Frame problem and prior art", calls: ["freeze"] },
      { label: "Compare 2+ designs", calls: ["draft", "dissolve"] },
      { label: "Machine-verify build", calls: ["goodhart"], note: "Gates, bisect, checks in code." },
      { label: "Keep shape owned and stress-test", calls: ["judge", "premortem"] },
    ],
    example: {
      cmd: "/hunch:hammock",
      input: "Solve cross-team conflicts on logged-out pages without adding approvals.",
      did: "Would route through only the moves that fit, keeping framing and shape human-held while machines verify checks and gates.",
      out: ["No result recorded: this skill has not been run on that ask."],
    },
  },
};
