import type { Register } from "claude-code";
import { register as planner } from "./planner.ts";
import { register as reach } from "./reach.ts";
import { register as sketch } from "./sketch.ts";
import { register as slop } from "./slop.tsx";

export const register: Register = (on, options) => {
  reach(on, options);
  sketch(on, options);
  slop(on, options);
  planner(on, options);
};
