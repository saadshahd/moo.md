import type { Register } from "claude-code";
import { dreamButton, dreamCheck } from "./dream.tsx";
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
  tendMessage,
  tendOnDemand,
  tendPane,
  tendPromptSubmit,
  tendReply,
  tendSessionEnd,
  tendSessionStart,
  tendSkillRow,
  tendTurnEnd,
} from "./tend.tsx";
import { redrawEnter, redrawTurnEnd } from "./redrawAll.ts";
import { redrawCommand, redrawSessionStart, redrawWait } from "./redrawWait.ts";
import { unsaidTurnEnd } from "./unsaid.tsx";

/* hunch's parts share this one module, where an event takes one hook per matcher: each event is
 * registered here once, and its hook runs each part that acts on it, in turn. */

// A part's step at a shared event may fail at every turn: each failure shows once.
const failed = new Set<string>();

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
    const text = `${name}: ${err instanceof Error ? err.message : String(err)}`;
    if (!failed.has(text)) $.ui.toast(text);
    failed.add(text);
    return undefined;
  }
}

export const register: Register = (on, options) => {
  on("session.start", async ($, e, next) => {
    const r = await next(e);
    await runPart($, "tend", tendSessionStart($));
    await runPart($, "redraw", redrawSessionStart($));
    runPart($, "dream", dreamCheck($, options));
    return r;
  });
  on("turn.complete", async ($, e, next) => {
    const r = await next(e);
    const wait = await redrawWait($, options);
    await runPart($, "tend", tendTurnEnd($, e, wait));
    await runPart($, "redraw", redrawTurnEnd($, e, wait));
    await runPart($, "unsaid", unsaidTurnEnd($, e));
    await runPart($, "named skills", namedTurnEnd($, e));
    // The check reads files alone, and runs past the turn's end rather than holding it.
    if (!e.agentId) runPart($, "dream", dreamCheck($, options));
    return r;
  });
  on("prompt.submit", async ($, e, next) => {
    const named = (await runPart($, "named skills", namedEnter($, e))) ?? [];
    const redrawn = (await runPart($, "redraw", redrawEnter($))) ?? [];
    const context = [...(e.context ?? []), ...named, ...redrawn];
    return tendPromptSubmit($, context.length ? { ...e, context } : e, next);
  });
  on("session.compact", async ($, e, next) => {
    await runPart($, "named skills", namedCompact($, e));
    return tendCompact($, e, next);
  });
  on("session.end", async ($, e, next) => {
    if (e.reason === "clear") await runPart($, "named skills", namedClear($));
    return tendSessionEnd($, e, next);
  });
  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    const band = await tendBand($, e, next);
    const dream = await dreamButton($, e, options);
    if (!dream) return band;
    const { Box } = $.ui.resolve(e);
    return (
      <Box flexDirection="column">
        {band}
        {dream}
      </Box>
    );
  });

  on("command.run", { command: "long" }, ($) => tendLong($));
  on("command.run", { command: "cards" }, ($) => tendCards($));
  on("command.run", { command: "redraw" }, ($, e) => redrawCommand($, e, options));
  for (const name of ON_DEMAND)
    on("command.run", { command: name }, ($) => tendOnDemand($, name));
  on("session.append", { door: "tool-message" }, tendSkillRow);
  on("ui.close", tendClose);
  on("ui.render", { component: "AssistantMessage" }, tendReply);
  on("ui.message", tendMessage);
  on("ui.render", { component: "Pane" }, tendPane);
};
