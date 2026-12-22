import type { Register } from "claude-code";
import { holds } from "./core/holds.ts";
import { RULE } from "./core/reach.ts";
import { SKETCH_RULE } from "./sketch.ts";

export const register: Register = (on) => {
  on("prompt.submit", async ($, e, next) => {
    const read = await $.session.messages({ as: "api" });
    const texts = read.flatMap((m) =>
      m.content.flatMap((b) => (typeof b.text === "string" ? [b.text] : [])),
    );
    const lacking = [RULE, SKETCH_RULE].filter((rule) => !holds(texts, rule));
    return lacking.length === 0
      ? next(e)
      : next({ ...e, context: [...(e.context ?? []), ...lacking] });
  });
};
