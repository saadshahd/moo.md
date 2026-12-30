import type { HookFailure, Register } from "claude-code";
import { passOn, reason, showFailure } from "./fail-open.ts";
import {
  namedClear,
  namedCompact,
  namedEnter,
  namedTurnEnd,
} from "./named.tsx";
import {
  ON_DEMAND,
  tendBand,
  tendCards,
  tendClose,
  tendCompact,
  tendLong,
  tendOnDemand,
  tendPane,
  tendPromptSubmit,
  tendReply,
  tendSessionEnd,
  tendSessionStart,
  tendSkillRow,
  tendTurnEnd,
} from "./tend.tsx";
import { unsaidTurnEnd } from "./unsaid.tsx";

/* hunch's parts share this one module, where an event takes one hook per matcher: each event is
 * registered here once, and its hook runs each part that acts on it, in turn. */

/** One part's step at an event the parts share, and what it gave: a failure shows once, gives
 * nothing and stops no other part. */
async function runPart<T>(
  $: any,
  name: string,
  step: Promise<T>,
): Promise<T | undefined> {
  try {
    return await step;
  } catch (err) {
    showFailure($, name, err);
    return undefined;
  }
}

/** What a typed command answers when its hook failed. */
const commandFailed = (failure: HookFailure) => ({
  text: `tend: ${reason(failure)}`,
});

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    const r = await next(e);
    await runPart($, "tend", tendSessionStart($));
    return r;
  });
  on("turn.complete", async ($, e, next) => {
    const r = await next(e);
    await runPart($, "tend", tendTurnEnd($, e));
    await runPart($, "unsaid", unsaidTurnEnd($, e));
    await runPart($, "named skills", namedTurnEnd($, e));
    return r;
  });
  on("prompt.submit", async ($, e, next) => {
    const named = (await runPart($, "named skills", namedEnter($, e))) ?? [];
    const context = [...(e.context ?? []), ...named];
    return tendPromptSubmit($, named.length ? { ...e, context } : e, next);
  }).catch(($, e, next) => passOn($, e, next));
  on("session.compact", async ($, e, next) => {
    await runPart($, "named skills", namedCompact($, e));
    return tendCompact($, e, next);
  }).catch(($, e, next) => passOn($, e, next));
  on("session.end", async ($, e, next) => {
    if (e.reason === "clear") await runPart($, "named skills", namedClear($));
    return tendSessionEnd($, e, next);
  });
  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    return tendBand($, e, next);
  });

  on("command.run", { command: "long" }, ($) => tendLong($)).catch(
    (_$, _e, next) => commandFailed(next.error),
  );
  on("command.run", { command: "cards" }, ($) => tendCards($)).catch(
    (_$, _e, next) => commandFailed(next.error),
  );
  for (const name of ON_DEMAND)
    on("command.run", { command: name }, ($) => tendOnDemand($, name)).catch(
      (_$, _e, next) => commandFailed(next.error),
    );
  on("session.append", { door: "tool-message" }, tendSkillRow).catch(
    ($, e, next) => passOn($, e, next),
  );
  on("ui.close", tendClose).catch(($, e, next) => passOn($, e, next));
  on("ui.render", { component: "AssistantMessage" }, tendReply);
  on("ui.render", { component: "Pane" }, tendPane);
};
