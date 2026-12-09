export type MoveGroup = { heading: string; moves: string[] };

/** The Start pages (start/<name>.mdx) as one group, in the order a session
 * meets them. */
export const START_GROUP: MoveGroup = {
  heading: "Start",
  moves: ["intent", "shape", "consult", "compose", "full"],
};

/** The Moves menu's groups, in order: a short heading and its moves' page
 * names (moves/<name>.mdx). Every hope move page sits in exactly one group. */
export const MOVE_GROUPS: MoveGroup[] = [
  { heading: "The ask", moves: ["clarify", "elicit", "explain"] },
  { heading: "The bar", moves: ["deepen", "widen", "draft"] },
  { heading: "Rewrite", moves: ["reframe", "anchor", "reduce"] },
  { heading: "Angles", moves: ["inversion", "shift", "interrogate", "dissolve", "dig"] },
  { heading: "Hand off", moves: ["router", "target", "readback"] },
  { heading: "Evidence", moves: ["freeze", "judge"] },
];

/** The other three plugins' skill groups (hold/<name>.mdx, hunch/<name>.mdx,
 * sound/<name>.mdx), in the order readers meet them. */
export const HOLD_GROUP: MoveGroup = {
  heading: "hold · Comprehension",
  moves: ["learn", "grasp", "toy", "land"],
};

export const HUNCH_GROUP: MoveGroup = {
  heading: "hunch · Experimental",
  moves: ["brief", "complain", "dream", "fly", "pin", "smooth", "statechart"],
};

export const SOUND_GROUP: MoveGroup = {
  heading: "sound · Code taste (optional)",
  moves: ["setup", "prime", "review", "find", "stack"],
};
