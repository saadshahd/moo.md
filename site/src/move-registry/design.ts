import type { MoveMeta } from "../move-registry";

export const DESIGN_MOVES: MoveMeta[] = [
  // ── design · Interfaces, motion, systems (optional) ───────────────────────
  {
    id: "design/gate-motion",
    slug: "gate-motion",
    plugin: "design",
    signature: "motion -> verdict",
    claudeInvoke: "/design:gate-motion",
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
    routedBy: [],
    summary: "Find what is wrong with a screen, then fix it.",
    whenShort: "a design that feels wrong, typed /fix-design",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
];
