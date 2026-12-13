export type MoveGroup = { heading: string; moves: string[] };

/** The Start pages (start/<name>.mdx) as one group, in the order a session
 * meets them. */
export const START_GROUP: MoveGroup = {
  heading: "Start",
  moves: ["intent", "shape", "consult", "compose", "full"],
};

