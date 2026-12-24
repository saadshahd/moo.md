import type { MovePage } from "../move-pages";

export const HOLD_PAGES: Record<string, MovePage> = {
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
};
