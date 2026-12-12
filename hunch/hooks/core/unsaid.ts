import type { Question } from "./tend.ts";

export const KINDS = {
  ask: { label: "Ask", checked: true },
  bar: { label: "Bar", checked: true },
  not: { label: "Not", checked: false },
  assumed: { label: "Assumed", checked: false },
} as const;
export type Kind = keyof typeof KINDS;
export type Line = { kind: Kind; text: string };
export type Order = { text: string; lines: Line[] };

const KIND_OF = new Map<string, Kind>(
  Object.entries(KINDS).map(([kind, { label }]) => [label, kind as Kind]),
);
const LINE_RE = new RegExp(
  `^\\*\\*(${[...KIND_OF.keys()].join("|")}):\\*\\*\\s*(\\S.*)$`,
);
const FENCE_RE = /^\s*```/;

function readLine(line: string): Line | undefined {
  const [, label, text] = line.match(LINE_RE) ?? [];
  const kind = label && KIND_OF.get(label);
  return kind && text ? { kind, text: text.trim() } : undefined;
}

/** A reply's work order: its last run of labelled lines outside code, blank lines allowed between;
 * a restated order replaces the one before. */
export function lastOrder(answer: string): Order | undefined {
  const runs: { raw: string[]; lines: Line[] }[] = [];
  let fenced = false;
  let open = false;
  for (const raw of answer.split("\n")) {
    if (FENCE_RE.test(raw)) fenced = !fenced;
    const line = fenced ? undefined : readLine(raw);
    if (line) {
      if (!open) runs.push({ raw: [], lines: [] });
      runs.at(-1)!.raw.push(raw.trim());
      runs.at(-1)!.lines.push(line);
      open = true;
    } else if (raw.trim()) open = false;
  }
  const last = runs.at(-1);
  return last && { text: last.raw.join("\n"), lines: last.lines };
}

export const LABELS = ["said", "assumed"] as const;
export const LABEL_MODEL = "haiku";
export type Label = (typeof LABELS)[number];
export const WORDS_KEPT = 40_000;

/** What the model reads to label one line: the user's words, the line, and what each label means. */
export function labelText(words: readonly string[], line: string): string {
  const said = words.map((w) => `<words>\n${w}\n</words>`).join("\n");
  return `The user's own words in this session, oldest first:
${said.slice(-WORDS_KEPT)}

A line an agent wrote into the user's work order:
<line>${line}</line>

said: the user's words ask for, or pick, everything this line requires.
assumed: the line requires something the user's words never asked for or picked.`;
}

export const MAX_CHECKS = 3;

/** Whether an order is checked: one not checked yet, while fewer than MAX_CHECKS ran. */
export function shouldCheck(
  checked: readonly string[],
  order: string,
): boolean {
  return checked.length < MAX_CHECKS && !checked.includes(order);
}

/** The question a line the user never said becomes. */
export function question(line: Line): Question {
  return {
    q: `You never said "${line.text}". Keep it in the work order?`,
    options: ["keep", "drop"],
  };
}

/** A reply's order still to check, given the orders checked so far. */
export function dueOrder(
  checked: readonly string[],
  answer: string,
): Order | undefined {
  const order = lastOrder(answer);
  return order && shouldCheck(checked, order.text) ? order : undefined;
}

/** A model's answer as a label: none when it names neither. */
export function readLabel(answer: string): Label | undefined {
  const text = answer.trim().toLowerCase();
  if (text.includes("assumed")) return "assumed";
  if (text.includes("said")) return "said";
  return undefined;
}

/** The questions for an order's checked lines that the user never said; `ask` puts one prompt to a
 * model and gives its answer, or nothing when it did not answer. */
export async function unsaidQuestions(
  order: Order,
  words: readonly string[],
  ask: (prompt: string) => Promise<string | undefined>,
): Promise<string[]> {
  const lines = order.lines.filter((l) => KINDS[l.kind].checked);
  const labels = await Promise.all(
    lines.map(async (l) => {
      const answer = await ask(
        `${labelText(words, l.text)}\n\nReply with exactly one word: said or assumed.`,
      );
      return answer === undefined ? undefined : readLabel(answer);
    }),
  );
  return lines
    .filter((_, i) => labels[i] === "assumed")
    .map((l) => question(l).q);
}
