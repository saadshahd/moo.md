import type { Register } from "claude-code";
import { holds } from "../hosts/core/holds.ts";
import { RULE } from "../hosts/core/reach.ts";
import { passOn, showFailure } from "./fail-open.ts";
import { SKETCH_RULE } from "./sketch.ts";

export const register: Register = (on) => {
  on("prompt.submit", async ($, e, next) => {
    try {
      const read = await $.session.messages({ as: "api" });
      const texts = read.flatMap((m) =>
        m.content.flatMap((b) => (typeof b.text === "string" ? [b.text] : [])),
      );
      const lacking = [RULE, SKETCH_RULE].filter((rule) => !holds(texts, rule));
      if (lacking.length > 0)
        e = { ...e, context: [...(e.context ?? []), ...lacking] };
    } catch (err) {
      showFailure($, "reach", err);
    }
    return next(e);
  }).catch(($, e, next) => passOn($, e, next));
};
