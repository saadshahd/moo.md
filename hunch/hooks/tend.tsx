import type { Args, RenderInput } from "claude-code";
import { isTextKind, TEXT_RULES, type TextKind } from "./textKinds.ts";
import { MEASURE, layout, type Band, type Item } from "./band.tsx";
import { within, type Wait } from "./redrawWait.ts";

export type Question = { q: string; options: string[] };
/** One expert's idea to try; `test` pits it against the version that exists; `chosen` is absent
 * where the reply left the pick to the user. */
export type Idea = {
  by: string;
  idea: string;
  why?: string;
  test?: string;
  chosen?: boolean;
};
export type Card = {
  facts?: string[];
  /** What the agent would change and kept to itself, from the complain skill. */
  suggestions?: string[];
  questions?: Question[];
  ideas?: Idea[];
  /** The path or link of a draft the user approved in the session; "" clears it. */
  draft?: string;
  /** The skills the work still owes, in the order they run. */
  steps?: Step[];
};
/** A skill the work still owes, and when it runs. */
export type Step = { skill: string; when: string };
type Msg = { role: string; text: string; toolUses?: { tool: string }[] };
// What a card's facts are.
const FACTS =
  "what the user should carry forward — durable, in plain words, no file paths, tool steps or change details";

export const CARD_FORMAT = `End your reply with a \`\`\`card JSON block of what it settled; omit unchanged keys, [] clears a list:
{"facts":["…"],"questions":[{"q":"…","options":["…"]}],"draft":"…","steps":[{"skill":"…","when":"…"}]}
facts: ${FACTS}; one that settles a choice names what lost and quotes, in quotation marks, the user's exact words it rests on. questions: every question still open; the user's next prompt closes them all, so restate any still open. draft: the path or link of a draft the user approved this session; "" clears it. steps: the skills still to run for this work, in order, each with when it runs: those a loaded skill or a plan calls for.
The user cites items by 1-based position: \`fact 2: …\`, \`q1: <option> — …\`.`;
// Asked of consult, so `/ideas` lists its ideas to pick from.
export const IDEAS_FORMAT = `End your reply with a \`\`\`card JSON block of the ideas:
{"ideas":[{"by":"<expert>","idea":"…","why":"…","test":"…","chosen":true}],"questions":[{"q":"…","options":["…"]}]}
test: only where this idea's win differs from the one the reply names for all. chosen: true for an idea the reply chose, false for one it dropped, absent for one it left to the user. questions: only the picks the reply leaves to the user. The user cites an idea by its 1-based position: \`idea 2: …\`.`;
// The card each skill is asked for.
export const CARD_SKILLS = new Map([
  ...[
    "hope:intent",
    "hope:shape",
    "hope:clarify",
    "hope:elicit",
    "hope:draft",
    "hope:compose",
  ].map((k) => [k, CARD_FORMAT] as const),
  ["hope:consult", IDEAS_FORMAT],
]);
// A card opens at a line's start: one quoted inside a reply (`> ```card`) is text, not a card.
const CARD_RE = /(?<=^|\n)```card[^\S\n]*\n([\s\S]*?)\n```[^\S\n]*\n?/g;
const PANE = "tend";

const PAD = 2;
const CHIPS = ["questions", "suggestions"] as const;
// Kept in the card, shown only when asked for.
export const ON_DEMAND = ["facts", "ideas", "steps"] as const;

// ---- pure ----

// Also hides a block still streaming in, before its closing fence.
export function stripCards(text: string): string {
  return text
    .replace(CARD_RE, "")
    .replace(/(?<=^|\n)```card[\s\S]*$/, "")
    .trimEnd();
}

// A reply with more prose than two 80-column lines is redrawn short; tables and code don't count.
export const PROSE_MAX = 160;

/** The reply's prose: what is left once fenced code and table rows are out. */
export function prose(text: string): string {
  return text
    .replace(/(?<=^|\n)```[\s\S]*?(\n```|$)/g, "")
    .split("\n")
    .filter((l) => !l.trimStart().startsWith("|"))
    .join("\n")
    .trim();
}

/** A reply to a prompt that asks to explain, walk through or show-me is long because the user asked for long. */
const WANTS_LONG = /\bexplain\b|\bwalk\b|\bshow[- ]me\b/i;

const WH = "why|what|how|when|where|which|who|whose";
const PRONOUN = "i|you|we|they|this|that|these|those|there";
/** A sentence opens with a question form: a wh-word, or an auxiliary and a pronoun. "do it" is a command, so
 * "it" follows every auxiliary but "do". */
const QUESTION_FORM = new RegExp(
  `(?:^|[.!]\\s|\\n)\\s*(?:(?:${WH})|(?:is|are|was|were|does|did|can|could|should|would|will|have|has)\\s+(?:${PRONOUN}|it)|do\\s+(?:${PRONOUN}))\\b`,
  "i",
);

/** Whether the user's prompt puts a question: it holds a "?", or a sentence in it opens with a question form. */
export function putsQuestion(prompt: string): boolean {
  return prompt.includes("?") || QUESTION_FORM.test(prompt);
}

/** How tend cuts a finished reply: an instruction turn that asks the user nothing to one line; a turn that
 * asks, or answers a question the user put, to the short form. */
export type ReplyForm = "line" | "short";

export type Form = ReplyForm | TextKind;

/** Whether a turn asks the user to pick or approve: it called AskUserQuestion, or its reply ends on a question. */
export function asksUser(reply: string, tools: readonly string[]): boolean {
  const last = reply.trim().split("\n").at(-1) ?? "";
  return tools.includes("AskUserQuestion") || last.trimEnd().endsWith("?");
}

/** The width of a one-line cut, in characters: Plain's own line width. */
export const LINE_MAX = 80;

/** The form a finished reply is cut to, or undefined to leave it as written. */
export function cutFor(
  reply: string,
  prompt: string,
  asks: boolean,
): Form | undefined {
  if (WANTS_LONG.test(prompt)) return undefined;
  if (asks || putsQuestion(prompt))
    return prose(reply).length > PROSE_MAX ? "short" : undefined;
  const lines = reply.trim().split("\n");
  return lines.length > 1 || reply.trim().length > PROSE_MAX
    ? "line"
    : undefined;
}

// What won the user's blind ranking of real replies: short, but never a fact cut they'd act on.
const COVERAGE: Record<ReplyForm, string> = {
  short:
    "every decision it asks of the user, every result the user needs, every option it weighed with why that option won or lost, and its next action",
  line: "its answer, or the next action it gives the user",
};
const ONCE_SHORT: Record<ReplyForm, string> = { short: "short", line: "as one line" };
const TEXT_ONCE = "with fewer words";
const textCoverage = (kind: TextKind) =>
  `every point that changes what the reader does or decides, in the mood the text has (${TEXT_RULES[kind]})`;

/** The ask for what a reply must still say once it is short. */
function coverAsk(reply: string, form: Form): string {
  const [once, covers] = isTextKind(form)
    ? [TEXT_ONCE, textCoverage(form)]
    : [ONCE_SHORT[form], COVERAGE[form]];
  return `List what the reply below, which an agent sent to a user, must still say once it is rewritten ${once}: ${covers}. Leave out what the user would not act on, such as how the agent worked or context the user gave.
Give one item per line, in the reply's order, each in the fewest words that name it. Hand back the list alone.

<reply>
${reply}
</reply>`;
}

/** A cover list's items: its lines, list markers dropped. */
export function coverItems(list: string): string[] {
  return list
    .split("\n")
    .map((l) => l.trim().replace(/^(?:[-*+•]|\d+[.)])\s+/, ""))
    .filter(Boolean);
}

/** What a rewrite keeps in the reply's own words, beyond the cover list: the facts the user acts on. */
export const MUST_KEEP =
  "every step the user takes and when to take it, every detail of an option or proposal the user decides on, every figure, who does each action, the cause or reason behind each verdict, finding or fix, what the agent agreed to do from now on, and each offer or question waiting on the user";

/** The ask for a text of one kind: cut wording only, so every point the reader acts on stays, in the text's mood. */
function textAsk(kind: TextKind, keep: string) {
  return `Rewrite the reply below, which is ${TEXT_RULES[kind]}, with fewer words, and change nothing else: cut wording only, never a point.
Derive the rewrite from the items listed under it: say each item once, in the fewest words that carry it. Keep every point that changes what the reader does or decides, every condition and test that decides a rule, who has done what already, and the text's mood: a step still to do stays a step to do, a plan stays a plan, a claim stays as strong as the text makes it. Keep its first-line and last-line order, every row and column of its tables, its code and every item of its lists.${keep}
Keep every id, hash, run number, name and cross-reference the reader would look up: they locate things, so they are never wording.
The rewrite comes out shorter than the text, or, when nothing can go, is the text as it is. Hand back the rewrite alone.`;
}

/** The ask for one pass: the shortest rewrite of `text` that still covers `items` and keeps each of `asWritten`. */
function shortAsk(
  text: string,
  items: string[],
  asWritten: string[],
  form: Form,
): string {
  const keep = asWritten.length
    ? `\nKeep each of these exactly as the reply writes it: ${asWritten.join(" · ")}`
    : "";
  const how: Record<Form, string> = {
    ...Object.fromEntries(
      Object.keys(TEXT_RULES).map((k) => [k, textAsk(k as TextKind, keep)]),
    ),
    short: `Rewrite the reply below, which an agent sent to a user, as the shortest reply that still covers each item listed under it.
Derive the rewrite from those items, not by deleting sentences: say each item once, in the fewest words that carry it, and drop every word that carries none. Keep its first-line and last-line order, every row and column of its tables, its code and every item of its lists.${keep}
Keep, in the reply's own words, ${MUST_KEEP}.
Cut commit hashes, ids and dates unless the user must act on one.
Never pack several facts into one line: give each fact the user would act on its own sentence or row, and keep it rather than cut it.
The rewrite comes out shorter than the reply, or, when nothing can go, is the reply as it is. Hand back the rewrite alone.`,
    line: `Rewrite the reply below, which an agent sent to a user who has nothing to pick or approve, as one line of at most ${LINE_MAX} characters that covers each item listed under it: the answer, or the next action.
Derive the line from those items, not by deleting sentences: say each item once, in the fewest words that carry it. When the items do not fit ${LINE_MAX} characters, keep the answer or the next action and drop the rest. Use no table, list or code fence.${keep}
Cut commit hashes, ids and dates unless the user must act on one.
Hand back the line alone.`,
  };
  return `${how[form]}

<reply>
${text}
</reply>

<items>
${items.join("\n")}
</items>`;
}

const CODE = /`[^`\n]+`/g;
const LINK = /https?:\/\/[^\s)>\]|`"]+/g;
const LIST_NUMBER = /^(\s*)\d+[.)](?=\s)/gm;
const NUMBER = /(?<![\p{L}\p{N}_.])\d+(?:[.,:]\d+)*(?![\p{L}\p{N}_])/gu;
const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?";

/** Noise a short form may always cut: commit hashes, ids and dates. The long reply keeps it for Claude,
 * and `/long` shows it, so no check ever makes a short form keep it. */
const NOISE = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  /\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}\b/gi,
  /#\d+\b/g,
  /\b\d{8,}\b/g,
  /\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/g,
  new RegExp(`\\b${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b`, "g"),
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}(?:,?\\s+\\d{4})?\\b`, "g"),
];
const withoutNoise = (text: string) =>
  NOISE.reduce((t, noise) => t.replace(noise, " "), text);

/** What a short form keeps exactly as the reply writes it, by kind: each finds its own in a text. A number
 * counts outside code and links; noise never counts, nor does a list's numbering. */
const WORD_FOR_WORD = {
  code: (t) =>
    (t.match(CODE) ?? []).filter((c) => withoutNoise(c.slice(1, -1)).trim()),
  link: (t) => (t.match(LINK) ?? []).map((u) => u.replace(/[.,;:!?]+$/, "")),
  number: (t) =>
    withoutNoise(t.replace(CODE, " ").replace(LINK, " "))
      .replace(LIST_NUMBER, "$1")
      .match(NUMBER) ?? [],
} satisfies Record<string, (text: string) => string[]>;

/** Each token of `text` a short form keeps as written, once. */
export function wordForWord(text: string): string[] {
  return [
    ...new Set(Object.values(WORD_FOR_WORD).flatMap((find) => find(text))),
  ];
}

/** The `names`, then the tokens of `reply`, that `short` lacks. */
export function lostTokens(
  reply: string,
  short: string,
  names: string[],
): string[] {
  const kept = new Set(wordForWord(short));
  return [
    ...names.filter((n) => !short.includes(n)),
    ...wordForWord(reply).filter((t) => !kept.has(t)),
  ];
}

const COVER_LABELS = ["covered", "missing"] as const;
/** The model the label was measured on; a change of model is a new measurement. */
const LABEL_MODEL = "haiku";

/** What the label reads: a short form, and one item it must cover. */
function labelText(item: string, short: string): string {
  return `A short reply an agent sent to a user, and one item it must cover.
<reply>
${short}
</reply>
<item>${item}</item>

covered: the reply says what the item says, in any words.
missing: the reply leaves the item out, or says less than it.`;
}

/** A redraw cuts at most this many times; each pass rewrites the one before it. */
export const MAX_PASSES = 3;

/** One rewrite and what its checks found; `missing` stays empty unless the label read it. */
export type Pass = {
  text: string;
  capped: boolean;
  lost: string[];
  missing: string[];
};

/** What a redraw does after a pass: cut again, show a pass, or keep the reply long, for the fault named. */
type RedrawStep =
  | { kind: "cut" }
  | { kind: "show"; pass: Pass }
  | { kind: "long"; why: string };
/** Where a redraw ends. */
type End = Exclude<RedrawStep, { kind: "cut" }>;

/** What keeps a pass from showing, the first that holds. A rewrite that saves nothing would only swap
 * the agent's words for Haiku's. */
const FAULTS: {
  why: string;
  holds: (p: Pass, before: string, labelGates: boolean, form: Form) => boolean;
}[] = [
  { why: "cut off", holds: (p) => p.capped },
  {
    why: `not one line of ${LINE_MAX} characters`,
    holds: (p, _, __, form) =>
      form === "line" && (p.text.includes("\n") || p.text.length > LINE_MAX),
  },
  { why: "empty", holds: (p, _, __, form) => form === "line" && !p.text.trim() },
  { why: "lost a token", holds: (p, _, __, form) => form !== "line" && p.lost.length > 0 },
  {
    why: "left an item out",
    holds: (p, _, labelGates) => labelGates && p.missing.length > 0,
  },
  {
    why: "saved nothing",
    holds: (p, before, _, form) =>
      form === "line"
        ? p.text.length >= before.length
        : prose(p.text).length >= prose(before).length,
  },
];

/** After the latest pass, given the passes before it, each of which kept all: cut once more, or end on
 * the last pass that kept all, or on the long reply when none did. */
export function nextStep(
  reply: string,
  kept: Pass[],
  latest: Pass,
  labelGates: boolean,
  form: Form = "short",
): RedrawStep {
  const previous = kept.at(-1);
  const fault = FAULTS.find((f) =>
    f.holds(latest, previous?.text ?? reply, labelGates, form),
  );
  if (!fault)
    return form === "short" && kept.length + 1 < MAX_PASSES
      ? { kind: "cut" }
      : { kind: "show", pass: latest };
  return previous
    ? { kind: "show", pass: previous }
    : { kind: "long", why: fault.why };
}

/** Each idea's expert a reply names, so its short form never drops one. */
export function expertsNamed(answer: string): string[] {
  const reply = stripCards(answer);
  return (latestCard([{ role: "assistant", text: answer }]).ideas ?? [])
    .map((d) => d.by)
    .filter((n) => reply.includes(n));
}

/** A short key for a reply's text, so the store holds its short form without the long one. */
export function textKey(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++)
    h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${h.toString(36)}.${text.length}`;
}

const str = (v: unknown): v is string =>
  typeof v === "string" && v.trim() !== "";
// An explicit [] stays: it clears an older block's list.
// A draft may be "": it clears an older block's.
const anyString = (v: unknown): v is string => typeof v === "string";
const list = <T,>(v: unknown, keep: (x: any) => x is T): T[] | undefined =>
  Array.isArray(v) ? v.filter(keep) : undefined;

/** The model's JSON, keeping only well-formed parts, so a bad field can't break the band. */
export function cleanCard(c: any): Card {
  const card: Card = {
    facts: list(c.facts, str),
    suggestions: list(c.suggestions, str),
    questions: list(
      c.questions,
      (q): q is Question =>
        str(q?.q) && Array.isArray(q.options) && q.options.every(str),
    ),
    ideas: list(
      c.ideas,
      (d): d is Idea =>
        str(d?.by) &&
        str(d.idea) &&
        (d.why === undefined || str(d.why)) &&
        (d.test === undefined || str(d.test)) &&
        (d.chosen === undefined || typeof d.chosen === "boolean"),
    ),
    draft: anyString(c.draft) ? c.draft.trim() : undefined,
    steps: list(c.steps, (s): s is Step => str(s?.skill) && str(s.when)),
  };
  for (const k of Object.keys(card) as (keyof Card)[])
    if (card[k] === undefined) delete card[k];
  return card;
}

/** Each key from the newest block that has it: a clarify card keeps consult's ideas.
 * Suggestions add up instead, oldest first: a later one never hides an earlier, and a repeat shows once. */
export function latestCard(msgs: Msg[]): Card {
  const card: Card = {};
  const suggestions: string[] = [];
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (msgs[i].role !== "assistant") continue;
    for (const b of [...msgs[i].text.matchAll(CARD_RE)].reverse()) {
      let c: unknown;
      try {
        c = JSON.parse(b[1]);
      } catch {
        continue;
      }
      if (!c || typeof c !== "object" || Array.isArray(c)) continue;
      const clean = cleanCard(c);
      suggestions.unshift(...(clean.suggestions ?? []));
      for (const k of Object.keys(clean) as (keyof Card)[])
        if (k !== "suggestions" && !(k in card)) (card as any)[k] = clean[k];
    }
  }
  if (suggestions.length) card.suggestions = [...new Set(suggestions)];
  return card;
}

/** Lines of a reply that ask something, outside code and the card: each ends with `?`,
 * list markers dropped. None already in `known`, none twice. */
export function proseQuestions(text: string, known: string[]): string[] {
  const seen = new Set(known);
  const out: string[] = [];
  let fenced = false;
  for (const raw of stripCards(text).split("\n")) {
    if (raw.trim().startsWith("```")) fenced = !fenced;
    const q = raw.trim().replace(/^(?:[-*+>]\s+|\d+[.)]\s+)+/, "");
    if (fenced || !q.endsWith("?") || seen.has(q)) continue;
    seen.add(q);
    out.push(q);
  }
  return out;
}

/** The prompt with question `n`'s answer set to `pick`: its first `qn: <option>` already in `box`
 * swapped, the rest of the box as it was; undefined when no answer to it is there yet. */
export function swapAnswer(
  box: string,
  n: number,
  options: string[],
  pick: string,
): string | undefined {
  const at = `q${n}: `;
  const found = options
    .map((o) => ({ from: box.indexOf(at + o), len: at.length + o.length }))
    .filter((f) => f.from >= 0)
    // Of two answers at one place, the longer: "yes, later" over "yes".
    .sort((x, y) => x.from - y.from || y.len - x.len)[0];
  return (
    found &&
    box.slice(0, found.from) + at + pick + box.slice(found.from + found.len)
  );
}

/** The questions a turn leaves open: its reply's card's when it lists any, since a card lists every
 * open one; else those already open, then the ones it asked in prose, with no options. */
export function turnQuestions(answer: string, open: Question[]): Question[] {
  const carded = latestCard([{ role: "assistant", text: answer }]).questions;
  if (carded?.length) return carded;
  const asked = carded ?? open;
  return [
    ...asked,
    ...proseQuestions(
      answer,
      asked.map((q) => q.q),
    ).map((q) => ({ q, options: [] })),
  ];
}

/** The card with the questions still open in place of its blocks' own; `undefined` (a session from
 * before open questions were kept) leaves the blocks' own. */
export function withOpen(card: Card, open: Question[] | undefined): Card {
  if (!open) return card;
  const { questions: _, ...rest } = card;
  return open.length ? { ...rest, questions: open } : rest;
}

/** The card with the steps still owed in place of its blocks' own. */
function withSteps(card: Card, steps: Step[]): Card {
  const { steps: _, ...rest } = card;
  return steps.length ? { ...rest, steps } : rest;
}

/** What Claude reads beside the user's prompt while the card owes steps. */
export function owedLine(steps: Step[]): string {
  return `The card still owes ${steps.map((s) => `/${s.skill} (${s.when})`).join(", then ")}; run each with the Skill tool when its condition holds, and drop from the card's steps any step that no longer applies.`;
}

/** The card as the band shows it: Claude's open questions, then the ones it never asked. */
export function withUnheard(card: Card, unheard: Question[]): Card {
  return unheard.length
    ? { ...card, questions: [...(card.questions ?? []), ...unheard] }
    : card;
}

/** What Claude reads beside a prompt that answers questions it never asked: each one the prompt cites
 * by its number in the band (`q3: …`), counted after Claude's own `asked`. Undefined when it cites none. */
export function answeredContext(
  prompt: string,
  asked: number,
  unheard: Question[],
): string | undefined {
  const cited = unheard
    .map((q, i) => ({ q, n: asked + i + 1 }))
    .filter(({ n }) => new RegExp(`(?<!\\w)q${n}:`).test(prompt));
  return cited.length
    ? `The user's prompt answers questions the band asked them, which you never asked:\n${cited.map(({ q, n }) => `q${n}: ${q.q}`).join("\n")}`
    : undefined;
}

const REPLAY_HEAD =
  "The session card as it stood before this compaction, word for word:";

/** The message a compaction ends on: the whole card, word for word. Undefined for an empty card. */
export function replayCard(card: Card): string | undefined {
  if (!Object.keys(card).length) return undefined;
  return `${REPLAY_HEAD}\n\`\`\`card\n${JSON.stringify(card)}\n\`\`\`\n`;
}

/** The command a prompt starts with: `/hope:intent x` gives `hope:intent`; a path like `/a/b.md` gives none. */
export function slashName(text: string): string | undefined {
  return text.match(/^\/([\w:-]+)(?:\s|$)/)?.[1];
}

/** The slash command a name runs by: the one spelled so, else the one plugin's of that name;
 * undefined when none exists or several plugins have it. */
export function commandFor(names: string[], name: string): string | undefined {
  if (names.includes(name)) return name;
  const plugins = names.filter((n) => n.endsWith(`:${name}`));
  return plugins.length === 1 ? plugins[0] : undefined;
}

/** The command whose skill a row loads, from the folder its first line names:
 * `…/hope/13.11.0/skills/intent` gives `hope:intent` when that command exists, as a folder a
 * plugin nests deeper under `skills` does. */
export function loadedCommand(
  names: string[],
  row: string,
): string | undefined {
  const dir =
    row
      .match(/^Base directory for this skill: (.+)$/m)?.[1]
      ?.trim()
      .split("/") ?? [];
  const skill = dir.at(-1);
  if (!dir.slice(0, -1).includes("skills")) return undefined;
  return (
    names.find((n) => dir.some((plugin) => n === `${plugin}:${skill}`)) ??
    names.find((n) => n === skill)
  );
}

type Block = { type: string; text?: unknown };
/** A message as the model reads it, from `$.session.messages({ as: "api" })`. */
export type ApiMessage = { role: string; content: readonly Block[] };

const texts = (m: ApiMessage): string[] =>
  m.content.flatMap((b) =>
    b.type === "text" && typeof b.text === "string" ? [b.text] : [],
  );

/** Claude Code opens the row of each skill it loads on the skill's folder. */
const SKILL_ROW_RE = /^(?=Base directory for this skill: )/m;

/** The commands whose skills a message loads: rows on the user's side, never a reply or a tool's
 * output that quotes one. */
export function loadedIn(names: string[], m: ApiMessage): string[] {
  if (m.role !== "user") return [];
  return texts(m).flatMap((t) =>
    t.split(SKILL_ROW_RE).flatMap((row) => loadedCommand(names, row) ?? []),
  );
}

/** The steps the newest card that lists any still owes, each as the command it runs: a step whose
 * skill loads after that card has run, and one no command answers is none. */
export function owedSteps(
  messages: readonly ApiMessage[],
  names: string[],
): Step[] {
  const ran = new Set<string>();
  for (const m of [...messages].reverse()) {
    for (const c of loadedIn(names, m)) ran.add(c);
    const { steps } = latestCard([{ role: m.role, text: texts(m).join("\n") }]);
    if (steps)
      return steps.flatMap((s) => {
        const skill = commandFor(names, s.skill.replace(/^\//, ""));
        return skill && !ran.has(skill) ? [{ ...s, skill }] : [];
      });
  }
  return [];
}

export function bareFact(f: string): string {
  return f.replace(
    /^\s*(?:[\w-]+(?:\s+[\w-]+)?\s+confirmed|found|measured)\s*:\s*/i,
    "",
  );
}

/** A part of a consult reply, markdown as written, in the tone it draws in: an idea's head, a line
 * under an idea (`under` is the head's marker width), the line saying why it was chosen, a run of
 * text, or a blank row (`md` empty). */
export type Segment = {
  md: string;
  tone: "plain" | "dim" | "chosen";
  under?: number;
};

/** A consult reply cut where its tones change. What recedes: the lines under an idea, a dropped
 * idea whole, and every line after the list but a question. */
export function ideaSegments(text: string): Segment[] {
  const out: Segment[] = [];
  let inList = false;
  let listed = false;
  let marker = 0;
  // The run of text being added to: a table or a paragraph stays one block while its tone holds.
  let open: Segment | undefined;
  const push = (s: Segment) => {
    out.push(s);
    open = undefined;
  };
  for (const l of text.split("\n")) {
    const head = /^\d+\.\s.*\*\*.+?\*\*/.test(l);
    const dropped = !head && /^\d+\.\s.* — /.test(l) && (inList || !listed);
    if (head || dropped) {
      inList = listed = true;
      marker = l.match(/^\d+\.\s/)![0].length;
      push({ md: l, tone: head ? "plain" : "dim" });
    } else if (inList && /^\s+\S/.test(l))
      push({
        md: l.trim(),
        tone: /^\s+Chosen because\b/.test(l) ? "chosen" : "dim",
        under: marker,
      });
    // A blank line between ideas keeps them apart.
    else if (inList && !l.trim()) push({ md: "", tone: "plain" });
    else if (!l.trim()) {
      if (open) open.md += "\n";
    } else {
      inList = false;
      // Past the ideas, all but a question recedes: the win, and any note the rules left out.
      const tone = listed && !l.trim().endsWith("?") ? "dim" : "plain";
      if (open?.tone === tone) open.md += `\n${l}`;
      else {
        // A blank line where the tone changes stays a blank row.
        if (open?.md.endsWith("\n")) push({ md: "", tone: "plain" });
        push({ md: l, tone });
        open = out[out.length - 1];
      }
    }
  }
  for (const s of out) s.md = s.md.trimEnd();
  return out;
}

// The terminal draws a reply's text two columns in, after its ⏺.
const GUTTER = 2;

const line = (id: string, label: string): Item => ({ id, label, kind: "line" });
const note = (id: string, label: string): Item => ({ id, label, kind: "note" });
const title = (id: string, label: string): Item => ({
  id,
  label,
  kind: "title",
});
const under = (i: Item): Item => ({ ...i, indent: 2 });
const column = (i: Item): Item => ({ ...i, column: true });
// Entries a blank line apart, so each reads as one.
const spaced = (entries: Item[][][]): Item[][] =>
  entries.flatMap((e, i) => (i ? [[], ...e] : e));

/** A text's sentences, a clause after a semicolon counting as one. */
export function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+(?=[A-Z])|(?<=;)\s+/);
}

/** A fact's first sentence, then the rest of it: the claim, then what lost and why. */
export function factParts(f: string): [string, string] {
  const [head, ...rest] = sentences(bareFact(f));
  return [head, rest.join(" ")];
}

/** Facts as bullets a blank line apart: each claim, then what lost and why dim under it. */
function factRows(facts: string[]): Item[][] {
  return spaced(
    facts.map((f, i) => {
      const [head, rest] = factParts(f);
      return [
        [line(`probe:fact ${i + 1}`, `• ${head}`)],
        ...(rest ? [[under(note(`fact-note:${i}`, rest))]] : []),
      ];
    }),
  );
}

/** A chip's label with the one number that previews its card: how many. */
export function chipLabel(name: (typeof CHIPS)[number], card: Card): string {
  return `${name} ${card[name]?.length ?? 0}`;
}

/** A card's lines; each inner list is one row the arrows move along. */
export function cardRows(c: Card, name: string): Item[][] {
  if (name === "facts") return factRows(c.facts ?? []);
  if (name === "suggestions")
    return spaced(
      (c.suggestions ?? []).map((t, i) => [
        [line(`probe:suggestion ${i + 1}`, `• ${t}`)],
      ]),
    );
  if (name === "questions")
    return spaced(
      (c.questions ?? []).map((q, i) => [
        // Only its answers take a click.
        [title(`question:${i}`, `• ${q.q}`)],
        ...q.options.map((o, j) => [under(line(`answer:${i}:${j}`, `◦ ${o}`))]),
      ]),
    );
  if (name === "steps")
    return (c.steps ?? []).map((s, i) => [
      line(`probe:step ${i + 1}`, `• /${s.skill} — ${s.when}`),
    ]);
  if (name === "ideas")
    // The experts' names one column, so the ideas line up to compare; the why and the test sit under.
    // Only the idea is bold: the names and the reasons recede.
    return spaced(
      (c.ideas ?? []).map((d, i) => [
        [
          column(note(`idea-by:${i}`, d.by)),
          {
            ...line(`probe:idea ${i + 1}`, d.idea),
            ...(d.chosen !== false && { strong: true as const }),
          },
        ],
        ...[d.why, d.test && `A/B: ${d.test}`].flatMap((t, k) =>
          t
            ? [
                [
                  column(note(`idea-gap:${i}:${k}`, "")),
                  note(`idea-note:${i}:${k}`, t),
                ],
              ]
            : [],
        ),
      ]),
    );
  return [];
}

/** The rows of the card a compaction message carries, each part under its name; none for any other text. */
export function replayRows(text: string): Item[][] {
  if (!text.startsWith(REPLAY_HEAD)) return [];
  const c = latestCard([{ role: "assistant", text }]);
  return spaced(
    [...CHIPS, ...ON_DEMAND]
      .filter((n) => c[n]?.length)
      .map((n) => [[title(`replay:${n}`, n)], ...cardRows(c, n)]),
  );
}

/** The card on show and where: the pane, or the band when Claude Code won't place the pane. */
export type Shown = {
  item: string;
  where: "pane" | "band";
  /** The last card of an earlier session in this project, shown where the session has none. */
  earlier?: KeptCard;
};

/** A project's last card with facts, kept past the session that wrote it. */
export type KeptCard = { cwd: string; at: number; card: Card };

const KEPT_PROJECTS = 20;
// Not under "tend:", so the pruning of sessions skips it.
export const PROJECTS_KEY = "tend-projects";

/** One card per project, the newest first, at most KEPT_PROJECTS of them. */
export function keepCard(kept: KeptCard[], entry: KeptCard): KeptCard[] {
  return [entry, ...kept.filter((k) => k.cwd !== entry.cwd)].slice(
    0,
    KEPT_PROJECTS,
  );
}

/** The rows of what `shown` names: an earlier session's card is marked with its date and takes no click. */
function shownRows(card: Card, shown: Shown): Item[][] {
  const name = nameOf(shown.item);
  if (!shown.earlier) return cardRows(card, name);
  const { at, card: earlier } = shown.earlier;
  const day = new Date(at).toISOString().slice(0, 10);
  return [
    [note("earlier", `from an earlier session, ${day}`)],
    [],
    ...cardRows(earlier, name).map((row) =>
      row.map((i) => (i.kind === "line" ? { ...i, kind: "note" as const } : i)),
    ),
  ];
}

const nameOf = (item: string) => item.replace(/^card:/, "");

/** The band: its chips, each with content, and under them a card the pane couldn't show. */
export function bandModel(card: Card, shown: Shown | null): Band {
  return {
    chips: CHIPS.filter((n) => card[n]?.length).map((n) => ({
      id: `chip:${n}`,
      label: chipLabel(n, card),
      kind: "chip",
      // Client props refuse undefined, so an unmarked chip has no key at all.
      ...(shown?.item === `card:${n}` ? { open: true as const } : {}),
    })),
    // A blank line parts the card from the chips above it.
    body:
      shown?.where === "band" ? [[], ...shownRows(card, shown)] : [],
  };
}

// ---- state ----

let card: Card = {};
// The questions still open: a card block holds only those its writer chose, and the user's
// next prompt closes them all, however it answered them.
let open: Question[] | undefined;
// Questions Claude never asked, put in the band by another part of hunch; the user's next prompt closes
// them as it closes Claude's, and carries to Claude only the ones it answers.
let unheard: Question[] = [];
let shown: Shown | null = null;
let lastPane: Pick<Shown, "item" | "earlier"> | null = null;
let started = false;
let sessionId = "";
// Bumped to hand the keys back to the prompt: the Client redraws under a new key.
let fills = 0;
// The stem last put in the box, to swap while it stands bare.
let lastStem = "";
// How much of each Client's typed text has reached the prompt, by the Client's key.
const typedFrom = new Map<string, number>();
// Each long reply's short form, by textKey of the long one; `/long` shows the long ones again.
const short = new Map<string, string>();
// What the label called missing in each short form, by the same key: kept for a later measure, never shown.
const flagged = new Map<string, string[]>();
let showLong = false;
// The store keeps the latest short forms only: a session's replies would outgrow its share.
const KEPT_SHORT = 40;
const newest = <V,>(m: Map<string, V>) =>
  Object.fromEntries([...m].slice(-KEPT_SHORT));

// ---- effects ----

async function registerCommands($: any) {
  await $.command.register({
    name: "cards",
    description: "Reopen the pane",
    immediate: true,
  });
  await $.command.register({
    name: "long",
    description: "Show replies at full length, or short again",
    immediate: true,
  });
  for (const name of ON_DEMAND)
    await $.command.register({
      name,
      description: `Show this session's ${name}`,
      immediate: true,
    });
}

// A rewrite that fills its token cap was cut off, and with it the reply's closing ask.
// Haiku's thinking counts in its output tokens, about 2,000 on a 4,000-character reply,
// so the cap sits far above thinking and text together.
export const SHORT_CAP = 16_000;

/** Whether the covered/missing label decides which pass shows. It gates only once its rate on real
 * redraws meets its bar (skills/short-replies/HYPOTHESIS.md); below the bar it only reports. */
const LABEL_GATES = false;

/** The models the redraw was measured on; a change of either is a new measurement. */
const COVER_MODEL = "sonnet";
const REWRITE_MODEL = "haiku";

/** One model call; one that gets no answer fails the redraw. */
async function complete($: any, model: string, prompt: string) {
  const r = await $.model.complete({
    model,
    prompt,
    maxTokens: SHORT_CAP,
    timeoutMs: 60_000,
  });
  if (!r.isAnswered) throw new Error(`the short reply failed: ${r.reason}`);
  return r;
}

/** The items the label calls anything but covered in `text`. */
export async function missingItems(
  $: any,
  items: string[],
  text: string,
): Promise<string[]> {
  const labels = await Promise.all(
    items.map((i) =>
      $.model.classify(labelText(i, text), COVER_LABELS, {
        model: LABEL_MODEL,
      }),
    ),
  );
  return items.filter((_, k) => labels[k] !== "covered");
}

/** What a reply must still say once short, as a list of items. */
export async function cover(
  $: any,
  reply: string,
  form: Form = "short",
): Promise<string[]> {
  const items = coverItems(
    (await complete($, COVER_MODEL, coverAsk(reply, form))).text,
  );
  if (!items.length)
    throw new Error(
      "the short reply's cover list came back empty, so the reply stays long",
    );
  return items;
}

/** The redraw: list what the reply must cover, then cut, check and cut again until a pass fails or
 * MAX_PASSES ran. Model calls only; showing the outcome is the caller's. */
export async function redraw(
  $: any,
  reply: string,
  names: string[],
  form: Form = "short",
): Promise<{ items: string[]; passes: Pass[]; step: End }> {
  const items = await cover($, reply, form);
  const source = form === "line" ? items.join("\n") : reply;
  const asWritten = [...names, ...wordForWord(source)];
  const kept: Pass[] = [];
  for (;;) {
    const r = await complete(
      $,
      REWRITE_MODEL,
      shortAsk(kept.at(-1)?.text ?? reply, items, asWritten, form),
    );
    const latest: Pass = {
      text: r.text.trim(),
      capped: r.usage.output_tokens >= SHORT_CAP,
      lost: lostTokens(source, r.text, names),
      missing: LABEL_GATES ? await missingItems($, items, r.text) : [],
    };
    const step = nextStep(reply, kept, latest, LABEL_GATES, form);
    if (step.kind !== "cut") return { items, passes: [...kept, latest], step };
    kept.push(latest);
  }
}

/** What the label calls missing in the pass a redraw shows. Below its bar it reads that pass alone,
 * for the record. */
export async function labelShown(
  $: any,
  items: string[],
  step: End,
): Promise<string[]> {
  if (step.kind !== "show") return [];
  return LABEL_GATES ? step.pass.missing : missingItems($, items, step.pass.text);
}

/** The names of the tools the session's latest turn called. */
async function turnTools($: any): Promise<string[]> {
  const rows = (await $.session.messages()) as Msg[];
  return rows
    .slice(rows.findLastIndex((m) => m.role === "user") + 1)
    .flatMap((m) => m.toolUses?.map((u) => u.tool) ?? []);
}

/** Redraws a finished reply once the turn ends: its long form already showed while it streamed.
 * A reply no pass could shorten whole just stays long. What the label calls missing is kept, unshown,
 * beside the short form, for a later measure. */
async function shorten(
  $: any,
  reply: string,
  names: string[],
  form: Form,
  live: () => boolean,
) {
  const { items, step } = await redraw($, reply, names, form);
  if (step.kind === "long" || !live()) return;
  const key = textKey(reply);
  const id = await sid($);
  short.set(key, step.pass.text);
  await save($, `tend:${id}:short`, newest(short));
  $.ui.invalidate("ui.render");
  if (form === "line") return;
  flagged.set(key, await labelShown($, items, step));
  await save($, `tend:${id}:flagged`, newest(flagged));
}

async function readSession($: any) {
  await sid($);
  const read = latestCard(await $.session.messages());
  const owed = read.steps
    ? owedSteps(await $.session.messages({ as: "api" }), await commandNames($))
    : [];
  card = withOpen(withSteps(read, owed), open);
  $.ui.invalidate("ui.render");
}

/** Runs a detached step of `part`; a failure is shown, never swallowed, and never breaks the hook that started it. */
export function loud($: any, part: string, p: Promise<unknown>) {
  p.catch((err: unknown) =>
    $.ui.toast(`${part}: ${err instanceof Error ? err.message : String(err)}`),
  );
}

// What the store kept of the session, back in memory; sid sets it going.
let loaded: Promise<unknown> = Promise.resolve();

/** The session this module now serves. `/clear` and a resume raise no `session.start`, so the
 * id is read at each use; a new one resets what the old session left in memory and loads what
 * the store kept of the new one. */
async function sid($: any): Promise<string> {
  const id: string = await $.session.id();
  if (id !== sessionId) {
    if (sessionId) reset();
    sessionId = id;
    loaded = load($, id).catch((err: unknown) =>
      $.ui.toast(
        `tend: couldn't read this session's band back: ${err instanceof Error ? err.message : String(err)}`,
      ),
    );
  }
  await loaded;
  return id;
}

/** A map back from what the store kept of it. */
function refill<V>(m: Map<string, V>, saved: unknown) {
  for (const [k, v] of Object.entries((saved as Record<string, V>) ?? {}))
    m.set(k, v);
}

async function load($: any, id: string) {
  const get = (k: string) => $.store.get(`tend:${id}:${k}`);
  refill(short, await get("short"));
  refill(flagged, await get("flagged"));
  open = (await get("open")) as Question[] | undefined;
  unheard = ((await get("unheard")) as Question[] | undefined) ?? [];
  $.ui.invalidate("ui.render");
  // Pruning reads every value in the store, seconds on a full one, so the replies never wait on it.
  if (!(await headless($))) loud($, "tend", keepRecent($, id));
}

/** A `-p` run or the SDK draws nowhere, so nobody sees what it would keep. Hooks spawn many:
 * each one kept would push a live session out of the store. */
export async function headless($: any): Promise<boolean> {
  return (await $.session.surfaces()).length === 0;
}

// tend draws from its own memory; the store only carries it past a reload or a resume. A write
// the store refuses (it holds 4 MiB in all) is shown once, and the band goes on without it.
let refused = false;

async function save($: any, key: string, value: unknown) {
  try {
    await $.store.set(key, value);
    refused = false;
  } catch (err) {
    if (!refused)
      $.ui.toast(
        `tend: couldn't save the band, so a reload or resume loses it: ${err instanceof Error ? err.message : String(err)}`,
      );
    refused = true;
  }
}

/** The store's sessions, newest first, with this one moved to the front. */
async function recent($: any, id: string): Promise<string[]> {
  const before =
    ((await $.store.get("tend:recent")) as string[] | undefined) ?? [];
  return [id, ...before.filter((s) => s !== id)];
}

// The store holds 4 MiB in all. A session starting keeps the newest sessions that fit in 3,
// itself whatever its size: the last MiB is its room to grow.
const KEPT_BYTES = 3 * 2 ** 20;

async function keepRecent($: any, id: string) {
  const order = await recent($, id);
  const keys = ((await $.store.keys()) as string[]).filter(
    (k) => k.startsWith("tend:") && k !== "tend:recent",
  );
  const values = await Promise.all(keys.map((k) => $.store.get(k)));
  const bytes = new Map<string, number>();
  keys.forEach((k, i) => {
    const s = k.split(":")[1];
    bytes.set(
      s,
      (bytes.get(s) ?? 0) + k.length + JSON.stringify(values[i] ?? null).length,
    );
  });
  const kept = [id];
  let used = bytes.get(id) ?? 0;
  // A session with nothing stored has nothing to keep; a live one rejoins at its next stop.
  for (const s of order.slice(1).filter((s) => bytes.has(s))) {
    used += bytes.get(s)!;
    if (used > KEPT_BYTES) break;
    kept.push(s);
  }
  // Delete first: a store already over its cap refuses every set, the list's included.
  for (const k of keys.filter((k) => !kept.includes(k.split(":")[1])))
    await $.store.delete(k);
  await save($, "tend:recent", kept);
}

async function setOpen($: any, questions: Question[]) {
  await sid($);
  open = questions;
  card = withOpen(card, open);
  $.ui.invalidate("ui.render");
  await save($, `tend:${sessionId}:open`, open);
}

async function setUnheard($: any, questions: Question[]) {
  await sid($);
  unheard = questions;
  $.ui.invalidate("ui.render");
  await save($, `tend:${sessionId}:unheard`, unheard);
}

/** Puts questions Claude never asked in the band's questions chip, after Claude's own; one the chip
 * already holds shows once. */
export async function addQuestions($: any, questions: Question[]) {
  await sid($);
  const held = new Set(withUnheard(card, unheard).questions?.map((q) => q.q));
  await setUnheard($, [
    ...unheard,
    ...questions.filter((q) => !held.has(q.q) && held.add(q.q)),
  ]);
}

async function showPane($: any, item: string, earlier?: KeptCard) {
  shown = { item, where: "pane", ...(earlier && { earlier }) };
  lastPane = { item, earlier };
  // Never takes the keys: they stay with the prompt; a click inside hands them over.
  $.ui.invalidate("ui.render");
  const r = await $.ui.open({ id: PANE, title: "tend", closeOnEscape: true });
  if (r.isPlaced) return;
  // Claude Code places a pane nobody asked for (a click in a Client is nobody's press) only on a
  // wide terminal. The card unfolds under the chips instead; the pane, left open and undrawn,
  // would show it a second time once the terminal widens.
  await $.ui.close({ id: PANE });
  shown = { item, where: "band", ...(earlier && { earlier }) };
  $.ui.invalidate("ui.render");
}

/** Folds the card away, wherever it shows. */
async function hide($: any) {
  if (shown?.where === "band") shown = null;
  else await $.ui.close({ id: PANE });
}

async function commandNames($: any): Promise<string[]> {
  return ((await $.command.list()) as { name: string }[]).map((c) => c.name);
}

/** The card a command's skill is asked for. */
function cardAsk(command: string | undefined): string[] {
  const format = CARD_SKILLS.get(command ?? "");
  return format ? [format] : [];
}

// A stem the user finishes and sends as their own words.
async function typeThrough($: any, ch: string) {
  const f = await $.prompt.fill({ text: ch, mode: "insert" });
  if (f.isFilled) fills++;
  $.ui.invalidate("ui.render");
}

async function fill($: any, text: string) {
  const box: string = (await $.prompt.read()).text;
  // A second press of the same line leaves the box as it is.
  if (box.trimEnd().endsWith(text.trimEnd())) return;
  // A stem left bare is swapped for the new one, never stacked: "idea 1: fact 2: " can't happen.
  const bare =
    lastStem && box.endsWith(lastStem)
      ? box.slice(0, -lastStem.length)
      : undefined;
  const f =
    bare === undefined
      ? await $.prompt.fill({ text, mode: "insert" })
      : await $.prompt.fill({ text: bare + text, mode: "replace" });
  lastStem = text;
  if (f.isFilled) fills++;
  else await $.prompt.suggest({ text });
}

// A second answer to a question takes the first one's place; the first starts its own line in
// the box, and is an answer, not a bare stem: the next line joins it rather than replacing it.
async function setAnswer($: any, n: number, options: string[], pick: string) {
  const box: string = (await $.prompt.read()).text;
  const swapped = swapAnswer(box, n, options, pick);
  const own = box.trim() && !box.endsWith("\n") ? "\n" : "";
  if (swapped === undefined) await fill($, `${own}q${n}: ${pick} `);
  else if (
    swapped !== box &&
    (await $.prompt.fill({ text: swapped, mode: "replace" })).isFilled
  )
    fills++;
  lastStem = "";
}

function reset() {
  card = {};
  open = undefined;
  unheard = [];
  shown = null;
  lastPane = null;
  typedFrom.clear();
  short.clear();
  flagged.clear();
  lastStem = "";
}

// What a press or Enter on a band or pane item does.
async function act($: any, id: string) {
  const [kind, ...rest] = id.split(":");
  const arg = rest.join(":");
  if (kind === "chip") {
    if (shown?.item === `card:${arg}`) await hide($);
    else await showPane($, `card:${arg}`);
  } else if (kind === "probe") await fill($, `${arg}: `);
  else if (kind === "answer") {
    const [i, j] = rest.map(Number);
    const q = withUnheard(card, unheard).questions?.[i];
    // Answered once sent, not on the click: an abandoned answer leaves the question up.
    if (q) await setAnswer($, i + 1, q.options, q.options[j]);
  } else if (kind === "close") await hide($);
  $.ui.invalidate("ui.render");
}

// ---- hooks: hooks/index.tsx registers each on its event ----

/** A new or resumed session: memory left from another one is dropped. */
export async function tendSessionStart($: any) {
  await sid($);
}

export async function tendSessionEnd(
  $: any,
  e: Args<"session.end">,
  next: any,
) {
  if (e.reason === "clear") reset();
  return next(e);
}

export async function tendLong($: any) {
  showLong = !showLong;
  $.ui.invalidate("ui.render");
  $.ui.toast(showLong ? "replies at full length" : "long replies short again");
  return {};
}

export async function tendCards($: any) {
  if (lastPane) await showPane($, lastPane.item, lastPane.earlier);
  else $.ui.toast("nothing to show");
  return {};
}

/** This project's kept card, for a session whose own has no facts; a store that fails to answer is shown once. */
async function lastProjectCard($: any): Promise<KeptCard | undefined> {
  try {
    const cwd = await $.session.cwd();
    const kept = ((await $.store.get(PROJECTS_KEY)) as KeptCard[] | undefined) ?? [];
    return kept.find((k) => k.cwd === cwd && k.card.facts?.length);
  } catch (err) {
    $.ui.toast(`tend: couldn't read the last card: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function keepProjectCard($: any) {
  const kept = ((await $.store.get(PROJECTS_KEY)) as KeptCard[] | undefined) ?? [];
  const entry = { cwd: await $.session.cwd(), at: Date.now(), card };
  await save($, PROJECTS_KEY, keepCard(kept, entry));
}

/** The command for one card kept to show on demand. */
export async function tendOnDemand($: any, name: (typeof ON_DEMAND)[number]) {
  if (card[name]?.length) await showPane($, `card:${name}`);
  else {
    const earlier = name === "facts" ? await lastProjectCard($) : undefined;
    if (earlier) await showPane($, "card:facts", earlier);
    else $.ui.toast(`no ${name} yet`);
  }
  return {};
}

/* A skill the session itself loads is asked for its card in the row that loads it; an agent's
 * skill is the agent's. Not `skill.prompt`: on Team, Enterprise and managed machines Claude
 * Code's built-in guard skips every installed plugin there. Not `tool.call`: a mod hooking it
 * keeps Code Mode off, and in Code Mode the row names no Skill call, only the skill's folder. */
export async function tendSkillRow(
  $: any,
  e: Args<"session.append">,
  next: any,
) {
  const { content } = e.message;
  const at = content.findIndex((b) => b.type === "text");
  if (e.agentId || e.origin.kind !== "tool" || at < 0) return next(e);
  const block = content[at] as { type: "text"; text: string };
  const [format] = cardAsk(loadedCommand(await commandNames($), block.text));
  if (!format) return next(e);
  const text = `${block.text}\n\n${format}`;
  return next({
    ...e,
    message: {
      ...e.message,
      content: content.map((b, i) => (i === at ? { ...block, text } : b)),
    },
  });
}

// The user's own prompt keeps a card already shown current: the model is asked for the keys this turn changes.
export async function tendPromptSubmit(
  $: any,
  e: Args<"prompt.submit">,
  next: any,
) {
  // A prompt that starts with a skill's command runs it, however the prompt arrived.
  const name = slashName(e.text);
  const asked = name ? cardAsk(commandFor(await commandNames($), name)) : [];
  const withContext = (more: string[]) =>
    more.length
      ? next({ ...e, context: [...(e.context ?? []), ...more] })
      : next(e);
  if (e.origin.kind !== "composer") return withContext(asked);
  const answered = answeredContext(
    e.text,
    card.questions?.length ?? 0,
    unheard,
  );
  const told = [
    ...(answered ? [answered] : []),
    ...(card.steps?.length ? [owedLine(card.steps)] : []),
  ];
  // Whatever it says, the prompt answers what was asked: a question the next reply leaves out stays closed.
  await setOpen($, []);
  await setUnheard($, []);
  if (asked.length || !Object.keys(card).length)
    return withContext([...asked, ...told]);
  return withContext([
    `Only if this turn settles or changes what the card holds (the block may follow the last line, whatever the reply format says):\n${CARD_FORMAT}`,
    ...told,
  ]);
}

/** After a turn of the session's own: its card and open questions, and a long reply redrawn short. */
export async function tendTurnEnd(
  $: any,
  e: Args<"turn.complete">,
  wait: Wait,
) {
  if (e.agentId) return;
  // Each turn moves the session to the front, so a long one outlives the sessions opened since.
  if (!(await headless($)))
    await save($, "tend:recent", await recent($, await sid($)));
  await readSession($);
  if (card.facts?.length && !(await headless($)))
    loud($, "tend", keepProjectCard($));
  await setOpen($, turnQuestions(e.answer, card.questions ?? []));
  const reply = stripCards(e.answer);
  const asked =
    ((await $.session.messages()) as Msg[]).findLast((m) => m.role === "user")
      ?.text ?? "";
  const by = expertsNamed(e.answer);
  const form = cutFor(reply, asked, asksUser(reply, await turnTools($)));
  if (form && !wait.off && !(await headless($)))
    loud(
      $,
      "tend",
      within($, wait.maxMs, (live) => shorten($, reply, by, form, live)),
    );
}

// A compaction keeps what its summary chose; the card it ends on keeps the rest whole.
// A reload re-raises session.start, a compaction never does, so the card rides the compaction itself.
export async function tendCompact(
  $: any,
  e: Args<"session.compact">,
  next: any,
) {
  const r = await next(e);
  if (e.agentId || !r.messages) return r;
  try {
    await sid($);
    /* The skill rows that show which steps ran leave with the compaction, so it replays only the steps still owed. */
    const kept = withSteps(latestCard(e.messages as Msg[]), card.steps ?? []);
    const text = replayCard(withOpen(kept, open));
    return text
      ? {
          ...r,
          messages: [
            ...r.messages,
            { role: "assistant" as const, text, toolUses: [] },
          ],
        }
      : r;
  } catch (err) {
    $.ui.toast(
      `tend: the card did not ride the compaction: ${err instanceof Error ? err.message : String(err)}`,
    );
    return r;
  }
}

export async function tendClose($: any, e: Args<"ui.close">, next: any) {
  const r = await next(e);
  if (e.id === PANE) {
    shown = null;
    $.ui.invalidate("ui.render");
  }
  return r;
}

// The card block is for the band; the model keeps it, the transcript doesn't show it.
export async function tendReply(
  $: any,
  e: RenderInput<"AssistantMessage">,
  next: any,
) {
  const stripped = stripCards(e.props.text);
  const replay = replayRows(e.props.text);
  // The card Claude carries past a compaction shows under its line, as the band draws it, without its clicks.
  if (replay.length) {
    const { Box, Text } = $.ui.resolve(e);
    const width = Math.min(e.props.bodyColumns ?? MEASURE, MEASURE) - GUTTER;
    return (
      <Box flexDirection="column">
        {await next({ ...e, props: { ...e.props, text: stripped } })}
        <Box flexDirection="column" paddingLeft={GUTTER}>
          {layout({ chips: [], body: replay }, width).map((l) => (
            <Box key={`l${l.y}`} height={1}>
              {l.cells.map((c, k) => (
                <Box
                  key={`c${k}`}
                  marginLeft={c.x - (k ? l.cells[k - 1].x + l.cells[k - 1].text.length : 0)}
                >
                  <Text bold={c.item.kind === "title" || !!c.item.strong} dimColor={c.item.kind === "note"}>
                    {c.text}
                  </Text>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    );
  }
  const text = (!showLong && short.get(textKey(stripped))) || stripped;
  if (text === e.props.text) return next(e);
  if (!text.trim()) {
    const { Box } = $.ui.resolve(e);
    return <Box />;
  }
  const draw = (t: string) => next({ ...e, props: { ...e.props, text: t } });
  const ideas =
    e.surface === "terminal" &&
    latestCard([{ role: "assistant", text: e.props.text }]).ideas?.length;
  const [first, ...rest] = ideas ? ideaSegments(text) : [];
  if (!rest.length) return draw(text);
  // A reply that ends on ideas: Claude Code draws its first part, ⏺ and all; the rest
  // follows under it in tone, so the change stands out and the rest recedes.
  const { Box, Text, Markdown } = $.ui.resolve(e);
  return (
    <Box flexDirection="column">
      {await draw(first.md)}
      <Box flexDirection="column" paddingLeft={GUTTER}>
        {rest.map((s, i) => (
          <Box key={`s${i}`} paddingLeft={s.under ?? 0}>
            {!s.md ? (
              <Text> </Text>
            ) : s.tone === "chosen" ? (
              <Text color="success">{s.md.replace(/\*\*?|`/g, "")}</Text>
            ) : (
              <Markdown text={s.md} dimColor={s.tone === "dim"} />
            )}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** tend's row of the band: its chips, and under them a card the pane couldn't show. */
export function tendBand($: any, e: RenderInput<"AbovePrompt">, next: any) {
  if (e.props.hasSurvey) return next(e);
  if (!started) {
    started = true;
    loud(
      $,
      "tend",
      (async () => {
        await registerCommands($);
        await readSession($);
      })(),
    );
  }
  const els = $.ui.resolve(e);
  // Surfaces with no Client (mobile, the editor's panel) keep their own band.
  if (!("Client" in els)) return next(e);
  const { Box, Client } = els;
  const band = bandModel(withUnheard(card, unheard), shown);
  if (!band.chips.length && !band.body.length) return <Box />;
  // A blank line parts the band from the reply above it, so the chips read as controls, not its last line.
  return (
    <Box marginTop={1}>
      <Client
        key={`band-${fills}`}
        module="./band.tsx"
        props={band}
        width={e.props.bodyColumns}
      />
    </Box>
  );
}

export async function tendMessage($: any, e: Args<"ui.message">, next: any) {
  const data = e.data as
    { act?: unknown; type?: unknown; release?: unknown } | undefined;
  const before = fills;
  // A failed act is shown; the message still passes on (hooks fail open).
  if (typeof data?.act === "string")
    await act($, data.act).catch((err) =>
      $.ui.toast(`tend: ${err?.message ?? err}`),
    );
  if (typeof data?.type === "string") {
    const done = typedFrom.get(e.element) ?? 0;
    typedFrom.set(e.element, data.type.length);
    if (data.type.length > done) await typeThrough($, data.type.slice(done));
  }
  if (data?.release === true) fills++;
  // A pane keeps the keys past its Client's redraw; reopening it hands them to the prompt.
  if (fills !== before && e.component === "Pane" && shown?.where === "pane") {
    const { item, earlier } = shown;
    await $.ui.close({ id: PANE });
    await showPane($, item, earlier);
  }
  $.ui.invalidate("ui.render");
  return next(e);
}

export function tendPane($: any, e: RenderInput<"Pane">, next: any) {
  if (e.requestId !== PANE) return next(e);
  const els = $.ui.resolve(e);
  if (!("Client" in els)) return next(e);
  const { Box, Client } = els;
  const name = nameOf(shown?.item ?? "");
  const width = Math.min(e.props.bodyColumns, MEASURE);
  // The whole pane is one Client: clicks and keys reach it, typing goes on to the prompt.
  const pane: Band = {
    chips: [],
    body: [
      [
        { id: "title", label: name, kind: "title" },
        { id: "close", label: "close", kind: "line" },
      ],
      [],
      ...(shown ? shownRows(withUnheard(card, unheard), shown) : []),
    ],
  };
  return (
    <Box width={width} paddingX={PAD} paddingY={1}>
      <Client
        key={`pane-${fills}`}
        module="./band.tsx"
        width={width - 2 * PAD}
        props={pane}
      />
    </Box>
  );
}
