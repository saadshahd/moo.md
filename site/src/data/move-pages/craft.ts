import type { MovePage } from "../move-pages";

export const CRAFT_PAGES: Record<string, MovePage> = {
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
};
