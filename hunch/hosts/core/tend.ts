export type Question = { q: string; options: string[] };
export type Idea = {
  by: string;
  idea: string;
  why?: string;
  test?: string;
  chosen?: boolean;
};
export type Ask = {
  said: string;
  where?: string;
  proof?: string;
  blocked?: boolean;
};
export type Step = { skill: string; when: string };
export type Card = {
  facts?: string[];
  suggestions?: string[];
  questions?: Question[];
  ideas?: Idea[];
  draft?: string;
  steps?: Step[];
  asks?: Ask[];
};
export type Msg = { role: string; text: string };

const FACTS =
  "what the user should carry forward — durable, in plain words, no file paths, tool steps or change details";
const FACTS_CHOICE =
  "one that settles a choice names what lost and quotes, in quotation marks, the user's exact words it rests on.";
const LIST_FACTS =
  "one line each (<= 80 chars), minimal plain words, no file paths, tool steps or quotes; if it settles a choice, add `(not <lost>)` briefly.";
const QUESTIONS =
  "every question still open; the user's next prompt closes them all, so restate any still open.";
const DRAFT = "the path or link of a draft the user approved this session";
const STEPS =
  "the skills still to run for this work, in order, each with when it runs: those a loaded skill or a plan calls for.";
const CITE_CARD =
  "The user cites items by 1-based position: `fact 2: …`, `q1: <option> — …`.";
const IDEAS_BODY =
  "test: only where this idea's win differs from the one the reply names for all. chosen: true for an idea the reply chose, false for one it dropped, absent for one it left to the user. questions: only the picks the reply leaves to the user. The user cites an idea by its 1-based position: `idea 2: …`.";

export const CARD_FORMAT = `End your reply with a \`\`\`card JSON block of what it settled; omit unchanged keys, [] clears a list:
{"facts":["…"],"questions":[{"q":"…","options":["…"]}],"draft":"…","steps":[{"skill":"…","when":"…"}]}
facts: ${FACTS}; ${FACTS_CHOICE} questions: ${QUESTIONS} draft: ${DRAFT}; "" clears it. steps: ${STEPS}
${CITE_CARD}`;

export const IDEAS_FORMAT = `End your reply with a \`\`\`card JSON block of the ideas:
{"ideas":[{"by":"<expert>","idea":"…","why":"…","test":"…","chosen":true}],"questions":[{"q":"…","options":["…"]}]}
${IDEAS_BODY}`;

export const LIST_CARD_FORMAT = `End your reply with a compact list of what it settled; one line per item (<= 80 chars), minimal words. Omit unchanged sections; an empty heading clears it:
Carried
1. <fact>
Open
q1. <question> — <option 1> / <option 2>
Next skills
1. /<skill> — <when>
Draft: <path>
Carried: ${LIST_FACTS}
Open: ${QUESTIONS}
Next skills: ${STEPS}
Draft: ${DRAFT}; "Draft:" alone clears it.
${CITE_CARD}`;

export const LIST_IDEAS_FORMAT = `End your reply with a compact list of the ideas; one line per item (<= 80 chars), minimal words:
Ideas
1. <expert>: <idea> — <why> (test: <test>; chosen / dropped)
Open
q1. <question> — <option 1> / <option 2>
${IDEAS_BODY}`;

export const ASKS_RULE = `Keep the user's open asks in an Asks list at the end of each reply where an ask comes in, moves or closes (it may follow the last line, whatever the reply format says); a reply where none does prints no list:
Asks
1. ✓ <short ask> — <the proof you saw>
2. ◐ <short ask> — <who has it, or where it stands>
3. ! <short ask> — <yours: the step only the user can do, or the blocker>
An ask is a user message requesting work or an answer (mid-turn included). A card answer (\`q1: …\`) or agent message (\`From <name>:\`, \`Follow this instruction:\`) is none; an ask this reply finishes never enters. List every ask when one changes, done ones too; a repeat stays one entry. Keep each line <= 80 chars in minimal words, outside code fences.
\`✓\` only with proof you saw: the link, PR, Issue or path, or what you checked (\`7 pages, links checked\`).
\`◐\` names the job or agent that has it, else \`working\` or \`#N\`; an ask handed to an Issue stays \`◐\` until you see that Issue closed. Several jobs under one ask stay one line, counted: \`4 of 5 checked, <job> left\`, then \`✓\` with \`5 of 5 checked\`. Work called done without proof stays \`◐\`: \`no proof yet\`, and \`sent back to <job>\` once you sent it back.`;

const SKILL_KEYS = [
  "hope:intent",
  "hope:shape",
  "hope:clarify",
  "hope:elicit",
  "hope:draft",
  "hope:compose",
];

export const CARD_SKILLS = new Map([
  ...SKILL_KEYS.map((k) => [k, CARD_FORMAT] as const),
  ["hope:consult", IDEAS_FORMAT],
]);

export const LIST_CARD_SKILLS = new Map([
  ...SKILL_KEYS.map((k) => [k, LIST_CARD_FORMAT] as const),
  ["hope:consult", LIST_IDEAS_FORMAT],
]);

export function stripCards(text: string): string {
  return text.replace(CARD_RE, "").trim();
}

export const CARD_RE = /(?<=^|\n)```card[^\S\n]*\n([\s\S]*?)\n```[^\S\n]*\n?/g;

/** A short key for a reply's text, so the store holds its short form without the long one. */

const str = (v: unknown): v is string =>
  typeof v === "string" && v.trim() !== "";

const anyString = (v: unknown): v is string => typeof v === "string";
const list = <T>(v: unknown, keep: (x: any) => x is T): T[] | undefined =>
  Array.isArray(v) ? v.filter(keep) : undefined;

const SAID_MAX = 120;

/** An ask with its words on one line, cut to SAID_MAX. */
function cleanAsk(a: Ask): Ask {
  const said = a.said.replace(/\s+/g, " ").trim();
  return {
    said: said.length > SAID_MAX ? `${said.slice(0, SAID_MAX - 1)}…` : said,
    ...(a.where?.trim() ? { where: a.where.trim() } : {}),
    ...(a.proof?.trim() ? { proof: a.proof.trim() } : {}),
    ...(a.blocked === true ? { blocked: true } : {}),
  };
}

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
    asks: list(
      c.asks,
      (a): a is Ask =>
        str(a?.said) &&
        (a.where == null || anyString(a.where)) &&
        (a.proof == null || anyString(a.proof)),
    )?.map(cleanAsk),
  };
  for (const k of Object.keys(card) as (keyof Card)[])
    if (card[k] === undefined) delete card[k];
  return card;
}

/** Each key from the newest block that has it, the asks from the newest Asks list: a clarify card keeps consult's ideas.
 * Suggestions add up instead, oldest first: a later one never hides an earlier, and a repeat shows once. */
export function latestCard(msgs: readonly Msg[]): Card {
  const card: Card = {};
  const suggestions: string[] = [];
  for (const { role, text } of msgs.toReversed()) {
    if (role !== "assistant") continue;
    const { asks } = parseListCard(text);
    if (asks && !card.asks) card.asks = asks;
    for (const [, json = ""] of [...text.matchAll(CARD_RE)].reverse()) {
      let c: unknown;
      try {
        c = JSON.parse(json);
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

export const ASKS_HEADING = "Asks";
const LIST_SECTIONS = new Set(["Carried", "Open", ASKS_HEADING, "Next skills"]);
const ITEM_RE = /^(?:[-*]|\d+[.)]|q\d+[.:])\s+(.*)$/;
const ASK_SYM_RE = /^([✓✔◐●○▸!✗⊘])\s+(.*)$/;
const DONE_SYMS = new Set(["✓", "✔"]);

function parseQuestionLine(body: string): Question {
  const sep = body.lastIndexOf(" — ");
  if (sep < 0) return { q: body.trim(), options: [] };
  const q = body.slice(0, sep).trim();
  const options = body
    .slice(sep + 3)
    .split(" / ")
    .map((o) => o.trim())
    .filter(Boolean);
  return { q, options };
}

function parseAskLine(body: string): Ask {
  let rest = body.trim();
  let done = false;
  let blocked = false;
  const sym = rest.match(ASK_SYM_RE);
  if (sym) {
    const [, mark = "", marked = ""] = sym;
    done = DONE_SYMS.has(mark);
    blocked = mark === "!";
    rest = marked.trim();
  }
  let proof: string | undefined;
  const proofMatch = rest.match(/^(.*?)\s*\(proof:\s*(.+?)\)\s*$/);
  if (proofMatch) {
    const [, claimed = "", shown = ""] = proofMatch;
    rest = claimed.trim();
    proof = shown.trim();
  }
  const sep = rest.lastIndexOf(" — ");
  if (sep < 0) return cleanAsk({ said: rest, proof, blocked });
  const said = rest.slice(0, sep).trim();
  const right = rest.slice(sep + 3).trim();
  if (done && !proof) return cleanAsk({ said, proof: right });
  return cleanAsk({
    said,
    where: right,
    proof,
    blocked,
  });
}

/** An Asks line's words, past its number or bullet; undefined for a line that is no ask. */
const askBody = (line: string): string | undefined =>
  line.match(ITEM_RE)?.[1] ?? (ASK_SYM_RE.test(line) ? line : undefined);

const askMark = (a: Ask) => (a.proof ? "✓" : a.blocked ? "!" : "◐");

/** Each ask as its line in an Asks list. */
export const askLines = (asks: Ask[]): string[] =>
  asks.map((a, i) =>
    [`${i + 1}. ${askMark(a)} ${a.said}`, a.proof ?? a.where]
      .filter(Boolean)
      .join(" — "),
  );

/** A reply without its Asks list, and that list as written, "" when it has none. */
export function splitAsks(text: string): { body: string; asks: string } {
  const lines = text.split("\n");
  let fenced = false;
  let from = -1;
  for (const [i, raw] of lines.entries()) {
    const l = raw.trim();
    if (l.startsWith("```")) fenced = !fenced;
    else if (!fenced && l === ASKS_HEADING) from = i;
  }
  if (from < 0) return { body: text, asks: "" };
  const length = lines
    .slice(from + 1)
    .findIndex((l) => l.trim() && askBody(l.trim()) === undefined);
  const to = length < 0 ? lines.length : from + 1 + length;
  return {
    body: [...lines.slice(0, from), ...lines.slice(to)].join("\n").trimEnd(),
    asks: lines.slice(from, to).join("\n").trimEnd(),
  };
}

function parseStepLine(body: string): Step | undefined {
  const sep = body.indexOf(" — ");
  if (sep < 0) return undefined;
  const skill = body.slice(0, sep).trim().replace(/^\//, "");
  const when = body.slice(sep + 3).trim();
  return skill && when ? { skill, when } : undefined;
}

export function parseListCard(text: string): Card {
  const raw: Record<string, unknown> = {};
  let section: string | undefined;
  let fenced = false;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    if (LIST_SECTIONS.has(trimmed)) {
      section = trimmed;
      if (section === "Carried") raw.facts = [];
      else if (section === "Open") raw.questions = [];
      else if (section === ASKS_HEADING) raw.asks = [];
      else if (section === "Next skills") raw.steps = [];
      continue;
    }
    if (trimmed === "Draft:" || trimmed.startsWith("Draft: ")) {
      section = undefined;
      raw.draft = trimmed.slice(6).trim();
      continue;
    }
    if (!section) continue;
    const body = (
      section === ASKS_HEADING ? askBody(trimmed) : trimmed.match(ITEM_RE)?.[1]
    )?.trim();
    if (body === undefined) {
      if (trimmed) section = undefined;
      continue;
    }
    if (section === "Carried") (raw.facts as string[]).push(body);
    else if (section === "Open")
      (raw.questions as Question[]).push(parseQuestionLine(body));
    else if (section === ASKS_HEADING)
      (raw.asks as Ask[]).push(parseAskLine(body));
    else if (section === "Next skills") {
      const step = parseStepLine(body);
      if (step) (raw.steps as Step[]).push(step);
    }
  }
  return cleanCard(raw);
}

export function latestListCard(msgs: Msg[]): Card {
  const card: Card = {};
  for (const { role, text } of msgs.toReversed()) {
    if (role !== "assistant") continue;
    const clean = parseListCard(text);
    for (const k of Object.keys(clean) as (keyof Card)[])
      if (!(k in card)) (card as any)[k] = clean[k];
  }
  return card;
}

/** Lines of a reply that ask something, outside code, the card and the Asks list: each ends with `?`,
 * list markers dropped. None already in `known`, none twice. */
export function proseQuestions(text: string, known: string[]): string[] {
  const seen = new Set(known);
  const out: string[] = [];
  let fenced = false;
  for (const raw of splitAsks(stripCards(text)).body.split("\n")) {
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

    .sort((x, y) => x.from - y.from || y.len - x.len)[0];
  return (
    found &&
    box.slice(0, found.from) + at + pick + box.slice(found.from + found.len)
  );
}

/** The questions a turn leaves open: its reply's card's when it lists any, since a card lists every
 * open one; else those already open, then the ones it asked in prose, with no options. */
export function turnQuestions(
  answer: string,
  open: Question[],
  parse: (msgs: Msg[]) => Card = latestCard,
): Question[] {
  const carded = parse([{ role: "assistant", text: answer }]).questions;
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

export const SKILL_TOOL = "with the Skill tool";

/** `run` says how this host runs a skill. */
export function owedLine(steps: Step[], run = SKILL_TOOL): string {
  return `The card still owes ${steps.map((s) => `/${s.skill} (${s.when})`).join(", then ")}; run each ${run} when its condition holds, and drop from the card's steps any step that no longer applies.`;
}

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

export const openAsks = (asks: Ask[] | undefined): Ask[] =>
  (asks ?? []).filter((a) => !a.proof);

export function carriedLine(asks: Ask[]): string {
  return `Asks the user sent earlier in this session, which this conversation no longer shows, are still open: ${asks.map((a) => `"${a.said}"${a.where ? ` (${a.where})` : ""}`).join("; ")}. Keep them in your Asks list, each \`✓\` only with proof you saw.`;
}

export function slashName(text: string): string | undefined {
  return text.match(/^\/([\w:-]+)(?:\s|$)/)?.[1];
}

export function commandFor(names: string[], name: string): string | undefined {
  if (names.includes(name)) return name;
  const plugins = names.filter((n) => n.endsWith(`:${name}`));
  return plugins.length === 1 ? plugins[0] : undefined;
}

export function cardAsk(
  command: string | undefined,
  skills: Map<string, string> = CARD_SKILLS,
): string[] {
  const format = skills.get(command ?? "");
  return format ? [format] : [];
}

/** tend's state on a host that shows no card: the card the replies' lists hold, and what the last
 * reply left open. */
export type ListTend = {
  card: Card;
  openQuestions: Question[];
  unheard: Question[];
  asks: Ask[];
};

export const LIST_TEND_EMPTY: ListTend = {
  card: {},
  openQuestions: [],
  unheard: [],
  asks: [],
};

/** What a turn's model reads beside the prompt on a host that shows no card, given the replies so
 * far, and the state the turn starts from. `run` says how this host runs a skill. */
export function listTurnStart(
  state: ListTend,
  prompt: string,
  replies: string[],
  run = SKILL_TOOL,
): { state: ListTend; texts: string[] } {
  const hasCard = replies.some((t) => Object.keys(parseListCard(t)).length > 0);
  const name = slashName(prompt);
  const asked = name
    ? cardAsk(commandFor([...LIST_CARD_SKILLS.keys()], name), LIST_CARD_SKILLS)
    : [];
  const answered = answeredContext(
    prompt,
    state.card.questions?.length ?? 0,
    state.unheard,
  );
  const owed = state.card.steps?.length
    ? [owedLine(state.card.steps, run)]
    : [];
  const cardAsks = new Set((state.card.asks ?? []).map((a) => a.said));
  const missingAsks = openAsks(state.asks).filter((a) => !cardAsks.has(a.said));
  const cardPrompt =
    asked.length || !hasCard
      ? []
      : [
          `Only if this turn settles or changes what the card holds (the list may follow the last line, whatever the reply format says):\n${LIST_CARD_FORMAT}`,
        ];
  return {
    state: { ...state, openQuestions: [], unheard: [] },
    texts: [
      ...asked,
      ...cardPrompt,
      ...(answered ? [answered] : []),
      ...owed,
      ...(missingAsks.length ? [carriedLine(missingAsks)] : []),
      ASKS_RULE,
    ],
  };
}

/** The state after a turn's replies on a host that shows no card. */
export function listTurnEnd(state: ListTend, replies: string[]): ListTend {
  const card = latestListCard(
    replies.map((text) => ({ role: "assistant", text })),
  );
  return {
    ...state,
    card,
    openQuestions: turnQuestions(
      replies.at(-1) ?? "",
      state.card.questions ?? [],
      latestListCard,
    ),
    asks: openAsks(card.asks ?? state.asks),
  };
}
