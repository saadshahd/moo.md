import type { Args, SessionMessage } from "claude-code";
import { update } from "claude-code";
import type { Unsaid } from "../hunch.d.ts";
import {
  KINDS,
  LABELS,
  LABEL_MODEL,
  MAX_CHECKS,
  WORDS_KEPT,
  labelText,
  lastOrder,
  question,
  shouldCheck,
  type Kind,
  type Label,
  type Line,
  type Order,
} from "../hosts/core/unsaid.ts";
import { addQuestions, headless, loud } from "./tend.tsx";

export {
  KINDS,
  LABELS,
  LABEL_MODEL,
  MAX_CHECKS,
  WORDS_KEPT,
  labelText,
  lastOrder,
  question,
  shouldCheck,
  type Kind,
  type Label,
  type Line,
  type Order,
};

/** Rows a session keeps as the user's that the user never typed: a task's notice, a peer's message,
 * a command's output, an interrupt. */
const NOT_TYPED =
  /^(?:<(?:task-notification|cross-session-message|teammate-message|local-command-stdout|local-command-caveat|bash-stdout|bash-stderr)\b|\[Request interrupted)/;
// What a slash command's row keeps of what the user typed.
const COMMAND_RE =
  /<command-name>([^<]*)<\/command-name>[\s\S]*?<command-args>([\s\S]*?)<\/command-args>/;
const REMINDER_RE = /<system-reminder>[\s\S]*?<\/system-reminder>/g;

/** What a row of the user's holds that they typed: a slash command with its arguments, or their prompt. */
function typed(text: string): string[] {
  const row = text.replace(REMINDER_RE, "").trim();
  const [, command, args = ""] = row.match(COMMAND_RE) ?? [];
  if (command !== undefined)
    return args.trim() ? [`${command} ${args.trim()}`] : [];
  return row && !NOT_TYPED.test(row) ? [row] : [];
}

/** The user's own words, oldest first: what they typed, and their answers to Claude's questions. */
export function userWords(messages: readonly SessionMessage[]): string[] {
  return messages.flatMap((m) =>
    m.role === "user"
      ? typed(m.text)
      : m.toolUses.flatMap((u) =>
          u.tool === "AskUserQuestion" && u.text ? [u.text] : [],
        ),
  );
}

/** One line's label, or undefined when the model named no label. */
export async function label(
  $: any,
  words: readonly string[],
  line: string,
): Promise<Label | undefined> {
  return (await $.model.classify(labelText(words, line), LABELS, {
    model: LABEL_MODEL,
  })) as Label | undefined;
}

const UNSAID = { plugin: "hunch", key: "unsaid" } as const;

async function check($: any, order: Order) {
  const lines = order.lines.filter((l) => KINDS[l.kind].checked);
  const words = userWords(await $.session.messages());
  const labels = await Promise.all(lines.map((l) => label($, words, l.text)));
  const assumed = lines.filter((_, i) => labels[i] === "assumed");
  if (assumed.length) await addQuestions($, assumed.map(question));
}

/** After a turn that answered: a work order it states has each line the user never said asked of them,
 * up to MAX_CHECKS orders a session. */
export async function unsaidTurnEnd($: any, e: Args<"turn.complete">) {
  if (e.reason !== "answer") return;
  const order = e.agentId ? undefined : lastOrder(e.answer);
  if (!order || (await headless($))) return;
  const { value } = await $.state.get(UNSAID);
  const checked = (value as Unsaid | undefined)?.checked ?? [];
  if (!shouldCheck(checked, order.text)) return;
  await update($, UNSAID, (s: Unsaid | undefined) => ({
    checked: [...(s?.checked ?? []), order.text],
  }));
  loud($, "unsaid", check($, order));
}
