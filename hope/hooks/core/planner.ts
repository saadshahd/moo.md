import type { Ask } from "../../state.d.ts";

/** A model that reads the user's message and either advises the working agent on the whole ask as it
 * stands now, or stays silent because the message changes nothing. Its reply has a correctness rate,
 * not a guarantee, so the text that carries it says it can be wrong. */

const PLANNER = `You advise a working agent while a user's ask grows. You see the conversation, your last advice, the work finished so far, the user's recorded taste, the skills the agent can use, and the newest message.

First decide. Find the words in the newest message that start, shape, change or add to the ask. If there are none, reply with the single word NONE. A go-ahead, a choice among options the agent offered, a status question, and word that a part is finished hold no such words.

Otherwise write advice for the whole ask as it stands now, under 150 words. It replaces your last advice.

Changed: the user's words, quoted, and what they change; on a first message, "new ask"
Keep: finished work that still serves the ask; leave out on a first message
Need: what the user wants to be able to do or decide with the result; or "unsure: it reads as X or Y"
Bar: what a top professional in that field would hold this result to, named for this ask
Taste: the recorded preferences that change this work
Skills: a listed skill whose "use when" the newest message meets, and when to call it; leave the line out when none does
Stop at: the edge of what the user asked for

Word every line as what to do. Name the actual thing in place of its category.`;

const CARRIER =
  "Advice from a planning model that read this ask, the user's instructions and their recorded taste. It replaces any earlier advice. The user has not seen it. It can be wrong: where the ask or a source says otherwise, follow the ask or the source.";

/** What the planner knows of the user, whatever they ask. */
export type Brief = {
  standing: string;
  project: string;
  taste: string;
  skills: string;
};

export type NamedText = { name: string; text: string };

export type Planned = { ask: Ask; context?: string; failure?: unknown };

export const UNSTARTED: Ask = { turns: [] };

const PER_FILE = 6_000;
const PER_SECTION = 100_000;

/** A message made only of these words shapes nothing, so it costs no model call. */
const GO_AHEAD =
  /^(?:(?:continue|proceed|carry on|keep going|go ahead|go on|go|do it|yes|yep|yeah|y|okay|ok|sure|please|thanks|thank you|lgtm)\b[\s,.!]*)*$/i;

const cut = (text: string) =>
  text.length > PER_FILE ? `${text.slice(0, PER_FILE)}\n[cut]` : text;

const orNone = (text: string) => text || "none";

/** The latest of `parts` that fit one section, in their order. */
function latest(parts: string[]): string {
  let room = PER_SECTION;
  const from = parts.findLastIndex((part) => (room -= part.length) < 0);
  return parts.slice(from + 1).join("\n\n");
}

const sections = (named: [title: string, text: string][]) =>
  named.map(([title, text]) => `# ${title}\n\n${text}`).join("\n\n");

const system = (brief: Brief) =>
  `${PLANNER}\n\n${sections([
    ["The user's standing instructions", orNone(brief.standing)],
    ["This project's instructions", orNone(brief.project)],
    ["The user's recorded taste", orNone(brief.taste)],
    ["Skills the agent can use", orNone(brief.skills)],
  ])}\n`;

const talk = ({ turns }: Ask) =>
  latest(
    turns.map(
      ({ text, reply }) =>
        `[User]\n${text}\n\n[Agent, last reply]\n${reply ?? "none"}`,
    ),
  );

const work = (files: NamedText[]) =>
  [
    "what the agent's last reply above says",
    latest(files.map(({ name, text }) => `## ${name}\n\n${cut(text)}`)),
  ]
    .filter(Boolean)
    .join("\n\n");

const prompt = (ask: Ask, message: string, files: NamedText[]) =>
  sections([
    ["The conversation so far", orNone(talk(ask))],
    ["Your last advice", ask.advice ?? "none"],
    ["Work finished so far", ask.turns.length ? work(files) : "none"],
    ["The newest message", message],
  ]);

function adviceIn(reply: string): string | undefined {
  const text = reply.trim();
  if (/^NONE\b/.test(text)) return undefined;
  if (!text.includes("Changed:"))
    throw new Error("the model's reply was neither advice nor NONE");
  return text;
}

/** `ask` with `reply` as what the agent last said to its newest message. */
export function answered(ask: Ask, reply: string | undefined): Ask {
  const last = ask.turns.at(-1);
  if (!last || !reply) return ask;
  return { ...ask, turns: [...ask.turns.slice(0, -1), { ...last, reply }] };
}

/** `ask` with `message` added, and the context that advises on it when the message changes the ask.
 * A failed call leaves the earlier advice standing. */
export async function plan(
  {
    ask,
    message,
    files,
    brief,
  }: {
    ask: Ask;
    message: string;
    files: NamedText[];
    brief: () => Promise<Brief>;
  },
  complete: (system: string, prompt: string) => Promise<string>,
): Promise<Planned> {
  const heard: Ask = { ...ask, turns: [...ask.turns, { text: message }] };
  if (GO_AHEAD.test(message.trim())) return { ask: heard };
  try {
    const advice = adviceIn(
      await complete(system(await brief()), prompt(ask, message, files)),
    );
    if (!advice) return { ask: heard };
    return {
      ask: { ...heard, advice },
      context: `${CARRIER}\n\n${advice}`,
    };
  } catch (failure) {
    return { ask: heard, failure };
  }
}

const FRONTMATTER = /^---\n([^]*?)\n---\n?/;

/** The memories that record how the user wants work done, each under its file name. */
export const tasteIn = (memories: NamedText[]) =>
  memories
    .filter(({ text }) =>
      /^\s*type: (feedback|user)\b/m.test(FRONTMATTER.exec(text)?.[1] ?? ""),
    )
    .map(
      ({ name, text }) => `## ${name}\n${text.replace(FRONTMATTER, "").trim()}`,
    )
    .join("\n\n");

/** The skill's own one-line description; none when it has no frontmatter or folds over lines. */
export const descriptionIn = (skill: string) =>
  /^description: *([^|>\s].*)$/m
    .exec(FRONTMATTER.exec(skill)?.[1] ?? "")?.[1]
    ?.replace(/^(["'])(.*)\1$/, "$2");

export const skillLine = (name: string, description: string) =>
  `- ${name}: ${description}`;
