import type { MovePage } from "../move-pages";

export const DESIGN_PAGES: Record<string, MovePage> = {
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
