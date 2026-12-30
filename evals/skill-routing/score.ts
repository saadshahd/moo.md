export type Prompt = { id: string; ask: string; skill: string | null };
export type Picks = Record<string, string | null>;

const TOLERANCE_POINTS = 5;

/** Reads a reply holding one JSON object that names a skill, or null, for each asked prompt. */
export function parsePicks(reply: string, ids: readonly string[]): Picks {
  const json = /\{[\s\S]*\}/.exec(reply)?.[0];
  if (!json) throw new Error(`no JSON object in reply: ${reply}`);
  const picks = JSON.parse(json);
  const unanswered = ids.filter((id) => !(id in picks));
  if (unanswered.length)
    throw new Error(`reply skips ${unanswered.join(", ")}: ${reply}`);
  return Object.fromEntries(ids.map((id) => [id, picks[id]]));
}

const percent = (part: number, whole: number) =>
  whole === 0 ? 0 : (100 * part) / whole;

const routed = (prompt: Prompt, runs: readonly Picks[]) =>
  runs.filter((picks) => picks[prompt.id] === prompt.skill).length;

const misrouted = (prompt: Prompt, runs: readonly Picks[]) =>
  runs.filter(({ [prompt.id]: pick }) => pick !== null && pick !== prompt.skill)
    .length;

const sum = (counts: readonly number[]) => counts.reduce((a, b) => a + b, 0);

/** Recall counts the prompts that call for a skill; false positives count every prompt. */
export function rates(prompts: readonly Prompt[], runs: readonly Picks[]) {
  const calling = prompts.filter((p) => p.skill !== null);
  return {
    recall: percent(
      sum(calling.map((p) => routed(p, runs))),
      calling.length * runs.length,
    ),
    falsePositives: percent(
      sum(prompts.map((p) => misrouted(p, runs))),
      prompts.length * runs.length,
    ),
  };
}

export function compare(
  prompts: readonly Prompt[],
  before: readonly Picks[],
  after: readonly Picks[],
) {
  const [was, is] = [rates(prompts, before), rates(prompts, after)];
  return {
    was,
    is,
    held:
      is.recall >= was.recall - TOLERANCE_POINTS &&
      is.falsePositives <= was.falsePositives + TOLERANCE_POINTS,
    worse: prompts.filter(
      (p) =>
        percent(routed(p, after), after.length) <
        percent(routed(p, before), before.length) - TOLERANCE_POINTS,
    ),
  };
}
