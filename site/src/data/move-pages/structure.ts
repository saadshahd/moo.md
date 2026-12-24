import type { MovePage } from "../move-pages";

export const STRUCTURE_PAGES: Record<string, MovePage> = {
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
};
