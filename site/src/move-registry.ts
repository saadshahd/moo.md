import { HOPE_MOVES } from "./move-registry/hope";
import { HOLD_MOVES } from "./move-registry/hold";
import { HUNCH_MOVES } from "./move-registry/hunch";
import { SOUND_MOVES } from "./move-registry/sound";
import { STRUCTURE_MOVES } from "./move-registry/structure";
import { CRAFT_MOVES } from "./move-registry/craft";
import { DESIGN_MOVES } from "./move-registry/design";

export type PluginId =
  "hope" | "hold" | "hunch" | "sound" | "structure" | "craft" | "design";

export type RelatedMove = {
  /** Doc entry id, e.g. "moves/clarify", "start/intent", "hold/learn". */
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

/** The parts of a signature such as "seed -> work order", in order. */
export const signatureParts = (signature: string) =>
  signature.split(/\s*(?:→|->)\s*/).filter(Boolean);

export const signatureEnds = (signature: string) => {
  const parts = signatureParts(signature);
  return { input: parts[0], output: parts[parts.length - 1] };
};

export const MOVES: MoveMeta[] = [
  ...HOPE_MOVES,
  ...HOLD_MOVES,
  ...HUNCH_MOVES,
  ...SOUND_MOVES,
  ...STRUCTURE_MOVES,
  ...CRAFT_MOVES,
  ...DESIGN_MOVES,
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
      "regime",
      "shape",
      "draft",
      "consult",
      "deepen",
      "reframe",
      "dissolve",
      "premortem",
      "inversion",
      "shift",
      "dig",
      "compose",
      "hammock",
      "problem",
      "prior-art",
      "tradeoffs",
    ],
  },
  {
    label: "Check it holds",
    entry: false,
    moves: [
      "judge",
      "isolate",
      "interrogate",
      "freeze",
      "widen",
      "anchor",
      "goodhart",
      "statechart",
      "ablate",
      "rival",
      "concept-review",
      "stress-test",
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
    moves: [
      "learn",
      "explain",
      "read-around",
      "intuition-first",
      "conceptual-order",
      "show-hidden-state",
      "learner-drives",
      "commit-then-reveal",
      "fix-what-misled",
      "held-check",
      "walk",
    ],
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
  signatureParts(signature).flatMap((side) => side.split(/ [|+] /));
