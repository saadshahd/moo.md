import type { Args } from "claude-code";
import type { Named } from "../hunch.d.ts";
import {
  laterCommands,
  missLine,
  namedSkills,
  runLine,
} from "../hosts/core/named.ts";
import { loadedIn, type ApiMessage } from "./tend.tsx";

export { laterCommands, missLine, namedSkills, runLine };

/* Claude Code runs only the command a prompt starts with: a skill named later in it
 * (`/compose /intent … /consult`) is text the agent may pass over. So at the user's own Enter, each
 * skill the prompt names that the conversation does not hold yet is named to Claude; at the turn's
 * end, one it still does not hold is named to Claude on the user's next prompt. No model call: the
 * prompt's words, the session's skill listing and the skill rows the conversation holds. */

const NAMED = { plugin: "hunch", key: "named" } as const;

/** Which of `skills` the conversation the model reads holds the text of. */
export function heldSkills(
  messages: readonly ApiMessage[],
  skills: string[],
): string[] {
  return [...new Set(messages.flatMap((m) => loadedIn(skills, m)))];
}

/** What Claude reads beside a prompt that names skills it does not hold yet. */
async function listedSkills($: any): Promise<string[]> {
  const { context } = await $.session.usage({ breakdown: "summary" });
  return (context.breakdown?.skills?.skillFrontmatter ?? []).map(
    (s: { name: string }) => s.name,
  );
}

async function held($: any, skills: string[]): Promise<string[]> {
  return heldSkills(await $.session.messages({ as: "api" }), skills);
}

/** At the user's own Enter, what Claude reads beside the prompt: the skills the last prompt named
 * that never ran, and the ones this prompt names that the conversation does not hold yet. */
export async function namedEnter(
  $: any,
  e: Args<"prompt.submit">,
): Promise<string[]> {
  if (e.origin.kind !== "composer") return [];
  const named = laterCommands(e.text).length
    ? namedSkills(e.text, await listedSkills($))
    : [];
  const holding = named.length ? await held($, named) : [];
  const fresh = named.filter((n) => !holding.includes(n));
  const { value } = await $.state.get(NAMED);
  const was = value as Named | undefined;
  if (!fresh.length && !was?.missed.length) return [];
  await $.state.set(NAMED, {
    asked: [...new Set([...(was?.asked ?? []), ...fresh])],
    missed: [],
  });
  return [
    ...(was?.missed.length ? [missLine(was.missed)] : []),
    ...(fresh.length ? [runLine(fresh)] : []),
  ];
}

/** At the end of a turn of the session's own: the skills the user named that the conversation still
 * does not hold, for the next prompt to name. A turn the user stopped drops what its prompt named. */
export async function namedTurnEnd($: any, e: Args<"turn.complete">) {
  if (e.agentId) return;
  const { value } = await $.state.get(NAMED);
  const was = value as Named | undefined;
  if (!was?.asked.length && !was?.missed.length) return;
  const open =
    e.reason === "aborted"
      ? was.missed
      : [...new Set([...was.asked, ...was.missed])];
  const holding = await held($, open);
  await $.state.set(NAMED, {
    asked: [],
    missed: open.filter((n) => !holding.includes(n)),
  });
}

/** Before a compaction takes the skill rows out of what the model reads: a named skill whose row is
 * there has run, so the turn's end does not name it again. */
export async function namedCompact($: any, e: Args<"session.compact">) {
  if (e.agentId) return;
  const { value } = await $.state.get(NAMED);
  const was = value as Named | undefined;
  if (!was?.asked.length) return;
  const holding = await held($, was.asked);
  await $.state.set(NAMED, {
    ...was,
    asked: was.asked.filter((n) => !holding.includes(n)),
  });
}

/** A `/clear` ends the conversation, and what its prompts named with it. */
export async function namedClear($: any) {
  await $.state.set(NAMED, { asked: [], missed: [] });
}
