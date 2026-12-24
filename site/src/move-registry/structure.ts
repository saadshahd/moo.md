import type { MoveMeta } from "../move-registry";

export const STRUCTURE_MOVES: MoveMeta[] = [
  // ── structure · Communication (optional) ──────────────────────────────────
  {
    id: "structure/say",
    slug: "say",
    plugin: "structure",
    signature: "seed -> sentences",
    claudeInvoke: "/structure:say",
    routedBy: [],
    summary:
      "Find the point of your notes or draft and hand back full sentences a listener follows.",
    whenShort:
      "notes, a draft, words said, a listener reaction, a listener must understand or act",
    hasDemo: false,
    shown: true,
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
    signature: "seed -> sketch",
    claudeInvoke: "/structure:sketch",
    routedBy: [],
    summary: "Draw one sketch that shows how parts sit, differ, move or count.",
    whenShort: "how parts sit, differ, move or count",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
];
