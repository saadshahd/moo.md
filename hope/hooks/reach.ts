import type { Register } from "claude-code";
import { holds } from "./core/holds.ts";
import { RULE } from "./core/reach.ts";

export const register: Register = (on) => {
  on("prompt.submit", async ($, e, next) => {
    const read = await $.session.messages({ as: "api" });
    const held = holds(
      read.flatMap((m) =>
        m.content.flatMap((b) => (typeof b.text === "string" ? [b.text] : [])),
      ),
      RULE,
    );
    return held
      ? next(e)
      : next({ ...e, context: [...(e.context ?? []), RULE] });
  });
};
