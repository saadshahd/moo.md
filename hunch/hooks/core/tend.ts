export type Question = { q: string; options: string[] };
export type Idea = {
  by: string;
  idea: string;
  why?: string;
  test?: string;
  chosen?: boolean;
};
export type Ask = { said: string; where?: string; proof?: string };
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

export const CARD_FORMAT = `End your reply with a \`\`\`card JSON block of what it settled; omit unchanged keys, [] clears a list:
{"facts":["…"],"questions":[{"q":"…","options":["…"]}],"draft":"…","steps":[{"skill":"…","when":"…"}]}
facts: ${FACTS}; one that settles a choice names what lost and quotes, in quotation marks, the user's exact words it rests on. questions: every question still open; the user's next prompt closes them all, so restate any still open. draft: the path or link of a draft the user approved this session; "" clears it. steps: the skills still to run for this work, in order, each with when it runs: those a loaded skill or a plan calls for.
The user cites items by 1-based position: \`fact 2: …\`, \`q1: <option> — …\`.`;

export const IDEAS_FORMAT = `End your reply with a \`\`\`card JSON block of the ideas:
{"ideas":[{"by":"<expert>","idea":"…","why":"…","test":"…","chosen":true}],"questions":[{"q":"…","options":["…"]}]}
test: only where this idea's win differs from the one the reply names for all. chosen: true for an idea the reply chose, false for one it dropped, absent for one it left to the user. questions: only the picks the reply leaves to the user. The user cites an idea by its 1-based position: \`idea 2: …\`.`;

export const ASKS_RULE = `Keep the user's open asks in a \`\`\`card JSON block at the end of each reply where an ask comes in, moves or closes (the block may follow the last line, whatever the reply format says):
{"asks":[{"said":"…","where":"…","proof":"…"}]}
An ask is a message from the user that asks for work or an answer, one sent mid-turn included. An answer to a card question (\`q1: …\`) is none, nor is another agent's message (\`From <name>:\`, \`Follow this instruction:\`); an ask this reply finishes never enters. said: the user's words, verbatim, up to 120 characters, cut with …. where: where it stands now, as \`working on it\`, \`with #N\`, \`with <agent>\` or \`yours: <what only the user can do>\`. proof: the link, PR, Issue or path that shows it done; an ask has one only when you saw it done. List every ask when one changes, done ones too; a repeat of an open ask stays one entry, in its first words. An ask handed to an Issue stays open, \`with #N\`, until you see that Issue closed.`;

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

export const CARD_RE = /(?<=^|\n)```card[^\S\n]*\n([\s\S]*?)\n```[^\S\n]*\n?/g;

const strings = (v: unknown) =>
  Array.isArray(v) && v.every((x) => typeof x === "string") ? v : undefined;

const cleanQuestion = (v: any): Question | undefined =>
  typeof v?.q === "string" && strings(v.options)
    ? { q: v.q, options: v.options }
    : undefined;

const cleanIdea = (v: any): Idea | undefined =>
  typeof v?.by === "string" && typeof v?.idea === "string"
    ? {
        by: v.by,
        idea: v.idea,
        ...(typeof v.why === "string" ? { why: v.why } : {}),
        ...(typeof v.test === "string" ? { test: v.test } : {}),
        ...(typeof v.chosen === "boolean" ? { chosen: v.chosen } : {}),
      }
    : undefined;

const cleanAsk = (v: any): Ask | undefined =>
  typeof v?.said === "string"
    ? {
        said: v.said,
        ...(typeof v.where === "string" ? { where: v.where } : {}),
        ...(typeof v.proof === "string" ? { proof: v.proof } : {}),
      }
    : undefined;

const cleanStep = (v: any): Step | undefined =>
  typeof v?.skill === "string" && typeof v?.when === "string"
    ? { skill: v.skill, when: v.when }
    : undefined;

const cleanList = <T>(v: unknown, f: (x: any) => T | undefined): T[] | undefined =>
  Array.isArray(v) ? v.map(f).filter((x): x is T => x !== undefined) : undefined;

export function cleanCard(c: any): Card {
  if (!c || typeof c !== "object" || Array.isArray(c)) return {};
  const facts = strings(c.facts);
  const suggestions = strings(c.suggestions);
  const questions = cleanList(c.questions, cleanQuestion);
  const ideas = cleanList(c.ideas, cleanIdea);
  const draft = typeof c.draft === "string" ? c.draft : undefined;
  const steps = cleanList(c.steps, cleanStep);
  const asks = cleanList(c.asks, cleanAsk);
  return {
    ...(facts ? { facts } : {}),
    ...(suggestions ? { suggestions } : {}),
    ...(questions ? { questions } : {}),
    ...(ideas ? { ideas } : {}),
    ...(draft !== undefined ? { draft } : {}),
    ...(steps ? { steps } : {}),
    ...(asks ? { asks } : {}),
  };
}

export function latestCard(msgs: Msg[]): Card {
  const card: Card = {};
  const suggestions: string[] = [];
  for (const m of msgs) {
    if (m.role !== "assistant") continue;
    for (const [, raw] of m.text.matchAll(CARD_RE)) {
      try {
        const next = cleanCard(JSON.parse(raw!));
        for (const s of next.suggestions ?? [])
          if (!suggestions.includes(s)) suggestions.push(s);
        Object.assign(card, next);
      } catch {}
    }
  }
  if (suggestions.length) card.suggestions = suggestions;
  return card;
}

export function proseQuestions(text: string, known: string[]): string[] {
  const seen = new Set(known);
  const out: string[] = [];
  let fenced = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const q = line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").trim();
    if (!q.endsWith("?") || seen.has(q)) continue;
    seen.add(q);
    out.push(q);
  }
  return out;
}

export function turnQuestions(answer: string, open: Question[]): Question[] {
  const blocks: Card[] = [];
  for (const [, raw] of answer.matchAll(CARD_RE)) {
    try {
      blocks.push(cleanCard(JSON.parse(raw!)));
    } catch {}
  }
  const hasQuestions = blocks.some((b) => b.questions);
  const base = hasQuestions
    ? (blocks.findLast((b) => b.questions)?.questions ?? [])
    : open;
  const prose = proseQuestions(
    answer.replace(CARD_RE, ""),
    base.map((q) => q.q),
  );
  return [...base, ...prose.map((q) => ({ q, options: [] }))];
}

export function owedLine(steps: Step[]): string {
  return `The card still owes ${steps.map((s) => `/${s.skill} (${s.when})`).join(", then ")}; run each with the Skill tool when its condition holds, and drop from the card's steps any step that no longer applies.`;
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
  return `Asks the user sent earlier in this project, which this conversation no longer shows, are still open: ${asks.map((a) => `"${a.said}"${a.where ? ` (${a.where})` : ""}`).join("; ")}. List them in your card's asks, and give a proof for each one you see done.`;
}

export function slashName(text: string): string | undefined {
  return text.match(/^\/([\w:-]+)(?:\s|$)/)?.[1];
}

export function commandFor(names: string[], name: string): string | undefined {
  if (names.includes(name)) return name;
  const plugins = names.filter((n) => n.endsWith(`:${name}`));
  return plugins.length === 1 ? plugins[0] : undefined;
}

export function cardAsk(command: string | undefined): string[] {
  const format = command && CARD_SKILLS.get(command);
  return format ? [`In this skill's reply:\n${format}`] : [];
}
