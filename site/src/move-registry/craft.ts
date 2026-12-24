import type { MoveMeta } from "../move-registry";

export const CRAFT_MOVES: MoveMeta[] = [
  // ── craft · Film, 3D, music, motion (optional) ────────────────────────────
  {
    id: "craft/make",
    slug: "make",
    plugin: "craft",
    signature: "seed -> piece",
    claudeInvoke: "/craft:make",
    routedBy: [],
    summary: "Plan and run the media skills a piece needs.",
    whenShort:
      "film, 3D, music or motion piece, typed /craft:make with a brief",
    hasDemo: false,
    shown: true,
    pairs: [],
  },
  {
    id: "craft/split-reference",
    slug: "split-reference",
    plugin: "craft",
    signature: "references -> roles",
    claudeInvoke: "/craft:split-reference",
    routedBy: ["craft/vary-slots", "make"],
    summary: "Split each reference into the roles it supplies.",
    whenShort: "references, examples, a style to reuse",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/lock-anchor",
        why: "the reference is an output of this piece that the others must match",
      },
      {
        id: "craft/vary-slots",
        why: "the style is reused across a series of pieces",
      },
    ],
  },
  {
    id: "craft/vary-slots",
    slug: "vary-slots",
    plugin: "craft",
    signature: "style -> house + slots",
    claudeInvoke: "/craft:vary-slots",
    routedBy: ["craft/split-reference", "make"],
    summary:
      "Fix a style's house values; fill its slots fresh in each piece of a series.",
    whenShort: "one style reused across reels, episodes, posts or tracks",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/split-reference",
        why: "one piece takes roles from references, and no series reuses them",
      },
    ],
  },
  {
    id: "craft/beat-budget",
    slug: "beat-budget",
    plugin: "craft",
    signature: "length -> beats",
    claudeInvoke: "/craft:beat-budget",
    routedBy: ["craft/cause-each-cut", "craft/name-moves", "make"],
    summary: "Plan a piece's run of events against its length.",
    whenShort: "ordering events over time, film, song, reel, talk, demo",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/cause-each-cut",
        why: "the question is one join, not the whole run",
      },
      {
        id: "craft/name-moves",
        why: "the question is what each step changes, not when it falls",
      },
    ],
  },
  {
    id: "craft/name-moves",
    slug: "name-moves",
    plugin: "craft",
    signature: "beats -> techniques",
    claudeInvoke: "/craft:name-moves",
    routedBy: ["craft/beat-budget", "make"],
    summary:
      "Name each technique (camera move, cut, section change) and build every beat from them.",
    whenShort:
      "directing a camera, an edit, an arrangement, a sequence felt change by change",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/beat-budget",
        why: "the question is when events fall, not what each changes",
      },
    ],
  },
  {
    id: "craft/lock-anchor",
    slug: "lock-anchor",
    plugin: "craft",
    signature: "parts -> anchor",
    claudeInvoke: "/craft:lock-anchor",
    routedBy: ["craft/split-reference", "make"],
    summary:
      "Fix the one part that constrains the rest; make every other part from it.",
    whenShort:
      "shots of one scene, sections of one song, views of one model, states of one screen",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/code-owns-exact",
    slug: "code-owns-exact",
    plugin: "craft",
    signature: "parts -> code + generator",
    claudeInvoke: "/craft:code-owns-exact",
    routedBy: ["make"],
    summary: "Code makes the exact parts; a generative model makes the look.",
    whenShort:
      "generative model and code share a job, exact text, numbers, sizes, timing, positions",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/ban-fakes",
    slug: "ban-fakes",
    plugin: "craft",
    signature: "quality -> causes",
    claudeInvoke: "/craft:ban-fakes",
    routedBy: ["craft/build-from-causes", "make"],
    summary:
      "Ban the cheap stand-ins for a quality (a grade for light, a reverb for space) and build its cause.",
    whenShort:
      "light, detail, weight, space, energy, a lazy imitation that reads as done",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/build-from-causes",
        why: "one condition to build from its sources",
      },
      {
        id: "craft/detail-where-seen",
        why: "the part is below what the viewer or listener can resolve",
      },
    ],
  },
  {
    id: "craft/one-clock",
    slug: "one-clock",
    plugin: "craft",
    signature: "time -> parts",
    claudeInvoke: "/craft:one-clock",
    routedBy: ["make"],
    summary:
      "Make picture, sound and motion functions of one time value, so every render repeats exactly.",
    whenShort: "parts stay in step over time, render must repeat exactly",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/cause-each-cut",
    slug: "cause-each-cut",
    plugin: "craft",
    signature: "parts -> joins",
    claudeInvoke: "/craft:cause-each-cut",
    routedBy: ["craft/beat-budget", "make"],
    summary: "Give each join between two parts a stated reason.",
    whenShort: "placing a cut, transition, section change or join",
    hasDemo: false,
    shown: false,
    pairs: [
      { id: "craft/beat-budget", why: "the run of events is not laid out yet" },
    ],
  },
  {
    id: "craft/build-from-causes",
    slug: "build-from-causes",
    plugin: "craft",
    signature: "condition -> sources",
    claudeInvoke: "/craft:build-from-causes",
    routedBy: ["craft/ban-fakes", "make"],
    summary:
      "Build a look from the real sources that cause it, not a filter over it.",
    whenShort:
      "night, distance, age, weather, a room's sound, a mood a filter could fake",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/ban-fakes",
        why: "several qualities, each with a cheap imitation",
      },
    ],
  },
  {
    id: "craft/detail-where-seen",
    slug: "detail-where-seen",
    plugin: "craft",
    signature: "parts -> detail",
    claudeInvoke: "/craft:detail-where-seen",
    routedBy: ["craft/ban-fakes", "make"],
    summary: "Size detail by how closely it is seen.",
    whenShort: "how much detail, resolution or effort to spend on a part",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/own-band",
    slug: "own-band",
    plugin: "craft",
    signature: "parts -> bands",
    claudeInvoke: "/craft:own-band",
    routedBy: ["make"],
    summary:
      "Give each layer sharing a space its own range (pitch, depth, brightness); lesser layers yield to the dominant one.",
    whenShort:
      "layers blur together, sounds in one mix, planes in one frame, elements in one view",
    hasDemo: false,
    shown: false,
    pairs: [],
  },
  {
    id: "craft/preview-ladder",
    slug: "preview-ladder",
    plugin: "craft",
    signature: "piece -> previews",
    claudeInvoke: "/craft:preview-ladder",
    routedBy: ["craft/measure-delivered", "make"],
    summary:
      "Climb from cheap previews to the full render, with approval at each rung.",
    whenShort: "slow or costly render, bounce or build, look not yet approved",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/measure-delivered",
        why: "the file is exported for delivery",
      },
    ],
  },
  {
    id: "craft/inspect-off-default",
    slug: "inspect-off-default",
    plugin: "craft",
    signature: "piece -> findings",
    claudeInvoke: "/craft:inspect-off-default",
    routedBy: [
      "craft/critique-rounds",
      "craft/find-causes",
      "craft/measure-delivered",
      "make",
    ],
    summary:
      "Check a piece in the views the default skips, where defects hide.",
    whenShort:
      "checking picture, sound, model or screen before calling it right",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/critique-rounds",
        why: "the work needs several passes of fixes, not one check",
      },
      {
        id: "craft/find-causes",
        why: "the owner named a feeling, not a defect",
      },
    ],
  },
  {
    id: "craft/critique-rounds",
    slug: "critique-rounds",
    plugin: "craft",
    signature: "findings -> fixes",
    claudeInvoke: "/craft:critique-rounds",
    routedBy: ["craft/inspect-off-default", "make"],
    summary: "Fix the worst defects each round until the piece holds.",
    whenShort: "refining a made thing over several passes",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/inspect-off-default",
        why: "one check, with no rounds to run",
      },
    ],
  },
  {
    id: "craft/find-causes",
    slug: "find-causes",
    plugin: "craft",
    signature: "feeling -> causes",
    claudeInvoke: "/craft:find-causes",
    routedBy: ["craft/inspect-off-default", "make"],
    summary: 'Turn a vague reaction ("floaty", "muddy") into ranked causes.',
    whenShort: "owner says floaty, muddy, looks fake, off",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/inspect-off-default",
        why: "the owner has not reacted; you are checking the work",
      },
    ],
  },
  {
    id: "craft/measure-delivered",
    slug: "measure-delivered",
    plugin: "craft",
    signature: "file -> measures",
    claudeInvoke: "/craft:measure-delivered",
    routedBy: ["craft/preview-ladder", "make"],
    summary: "Measure the exported file against the numbers the plan set.",
    whenShort: "video, audio, image or model exported or encoded for delivery",
    hasDemo: false,
    shown: false,
    pairs: [
      {
        id: "craft/preview-ladder",
        why: "the file is a preview whose look is not yet approved",
      },
      {
        id: "craft/inspect-off-default",
        why: "the fault has no planned number to measure",
      },
    ],
  },
];
