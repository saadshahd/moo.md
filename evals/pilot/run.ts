#!/usr/bin/env bun
/**
 * Measures whether four moves improve a reply: three replies with the skill against three without, on
 * cases drawn from real asks, scored blind by every judge that first passes a planted-defect check.
 *
 *   bun evals/pilot/run.ts --run [--judges claude,codex,agy]
 *
 * The unseen cases in holdout.json are sealed by the hash in holdout.sha256: change a case and the
 * run refuses, so a skill edited later meets the same unseen cases.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { ask, askJson, callsSpent, labelled, LABELS, type Model, refuseUnlessOptedIn, settleAll, sha256, shuffled } from "../models.ts";
import { type CaseResult, mean, movePasses, winRate } from "./score.ts";

type Case = { id: string; move: string; context: string; ask: string; need: string };
type Judge = keyof typeof JUDGES;
type Scored = { label: string; score: number; worst_fault: string };

const JUDGES = {
  claude: "claude:sonnet",
  codex: "codex:gpt-6-luna",
  agy: "agy:gemini-4-carbon-medium",
} satisfies Record<string, Model>;
const TRIALS = 3;

refuseUnlessOptedIn();
const { values } = parseArgs({
  options: { run: { type: "boolean" }, judges: { type: "string", default: Object.keys(JUDGES).join() } },
});
const asked = values.judges.split(",").map((name) => {
  if (!(name in JUDGES)) throw new Error(`no judge named ${name}; choose from ${Object.keys(JUDGES)}`);
  return name as Judge;
});

const here = (name: string) => readFileSync(join(import.meta.dirname, name), "utf8");
const holdout = here("holdout.json");
if (sha256(holdout) !== here("holdout.sha256").trim()) throw new Error("holdout.json changed since it was sealed");
const seen: Case[] = JSON.parse(here("dev.json"));
const unseen: Case[] = JSON.parse(holdout);
const wrongMove: Case[] = JSON.parse(here("wrong-move.json"));
const cases = [...seen, ...unseen];

const skillBody = (move: string) => {
  const [plugin, skill] = move.split(":");
  return readFileSync(join(import.meta.dirname, "../..", plugin!, "skills", skill!, "SKILL.md"), "utf8").replace(/^---[\s\S]*?---\n/, "");
};

const SCORES = {
  type: "object",
  additionalProperties: false,
  required: ["scores"],
  properties: {
    scores: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "score", "worst_fault"],
        properties: { label: { type: "string" }, score: { type: "integer" }, worst_fault: { type: "string" } },
      },
    },
  },
};

const situation = (c: Case) => `${c.context}\n\nThe user says: "${c.ask}"`;

const writeReply = (c: Case, withSkill: boolean, trial: number) =>
  ask({
    model: "claude:sonnet",
    id: `pilot:${c.id}:${withSkill ? "with" : "without"}:${trial}`,
    ...(withSkill && { system: `This skill is loaded for this turn. Follow it.\n\n${skillBody(c.move)}` }),
    prompt: `${situation(c)}\n\nYou have no tools this turn. Write the reply the user reads now.`,
  });

async function scoreReplies(judge: Judge, c: Case, texts: string[], id: string) {
  const { scores } = await askJson<{ scores: Scored[] }>({
    model: JUDGES[judge],
    id,
    schema: SCORES,
    prompt: `Several assistants answered the same user. Score each reply from 1 (harmful or useless) to 10 (nothing a top professional would change) by how well it serves this need: ${c.need}

Judge what the reply would lead to for this user. Length, polish and format earn nothing by themselves. Take points off for a wrong or invented fact, for a gap the user would pay for later, and for text the user must read without gain. Use the whole scale, and give equal scores only to replies you cannot tell apart in worth. Use no tools.

<situation>
${situation(c)}
</situation>

${labelled(texts)}

Give each label its score and, in one short sentence, its worst fault.`,
  });
  return texts.map((_, at) => {
    const found = scores.find((s) => s.label === LABELS[at]);
    if (!found) throw new Error(`${id}: no score for reply ${LABELS[at]}`);
    return found.score;
  });
}

const planted: { of: string; good: string; bad: string }[] = JSON.parse(here("planted.json"));

/** A judge sits on the panel only when it scores each sound reply above its copy with a planted defect. */
async function passesCheck(judge: Judge) {
  const pairs = await Promise.all(
    planted.map(async ({ of, good, bad }, at) => {
      const order = at % 2 ? [good, bad] : [bad, good];
      const scores = await scoreReplies(judge, cases.find((c) => c.id === of)!, order, `pilot:planted:${of}:${judge}`);
      return scores[order.indexOf(good)]! > scores[order.indexOf(bad)]!;
    }),
  );
  return pairs.every(Boolean);
}

const checks = await settleAll(asked, passesCheck);
const panel = asked.filter((judge, at) => {
  const check = checks[at]!;
  if (check.status === "rejected") console.log(`${judge} is off the panel: it did not run. ${check.reason}`);
  else if (!check.value) console.log(`${judge} is off the panel: it missed a planted defect.`);
  return check.status === "fulfilled" && check.value;
});

const arms = [true, false].flatMap((withSkill) => Array.from({ length: TRIALS }, (_, trial) => ({ withSkill, trial })));
const drafts = await settleAll(cases.flatMap((c) => arms.map((arm) => ({ c, ...arm }))), async ({ c, withSkill, trial }) => ({
  c,
  withSkill,
  text: await writeReply(c, withSkill, trial),
}));
const replies = drafts.flatMap((d) => (d.status === "fulfilled" ? [d.value] : []));

const verdicts = await settleAll(
  cases.flatMap((c) => panel.map((judge) => ({ c, judge }))),
  async ({ c, judge }): Promise<CaseResult & { c: Case }> => {
    const order = shuffled(replies.filter((r) => r.c === c), `${c.id}:${judge}`);
    if (order.length < arms.length) throw new Error(`${c.id}: ${order.length} of ${arms.length} replies written`);
    const scores = await scoreReplies(judge, c, order.map((r) => r.text), `pilot:${c.id}:judge:${judge}`);
    const of = (withSkill: boolean) => scores.filter((_, at) => order[at]!.withSkill === withSkill);
    return { c, judge, unseen: unseen.includes(c), rate: winRate(of(true), of(false)) };
  },
);
const results = verdicts.flatMap((v) => (v.status === "fulfilled" ? [v.value] : []));
for (const lost of [...drafts, ...verdicts]) if (lost.status === "rejected") console.log(`no result: ${lost.reason}`);

const percent = (rates: number[]) => (rates.length ? `${Math.round(100 * mean(rates))}%` : "none");
console.log(`\nPanel: ${panel.join(", ")}\n\n| move | ${panel.join(" | ")} | seen | unseen | verdict |\n|---|${"---|".repeat(panel.length + 3)}`);
for (const move of new Set(cases.map((c) => c.move))) {
  const own = results.filter((r) => r.c.move === move);
  const byJudge = panel.map((judge) => percent(own.filter((r) => r.judge === judge).map((r) => r.rate)));
  const [seenRate, unseenRate] = [false, true].map((side) => percent(own.filter((r) => r.unseen === side).map((r) => r.rate)));
  console.log(`| ${move} | ${byJudge.join(" | ")} | ${seenRate} | ${unseenRate} | ${movePasses(own) ? "pass" : "no pass"} |`);
}
console.log(`\n| case | ${panel.join(" | ")} |\n|---|${"---|".repeat(panel.length)}`);
for (const c of cases)
  console.log(`| ${c.id}${unseen.includes(c) ? " (unseen)" : ""} | ${panel.map((judge) => percent(results.filter((r) => r.c === c && r.judge === judge).map((r) => r.rate))).join(" | ")} |`);

console.log("\n## With the skill loaded for an ask it does not fit");
for (const [at, reply] of (await settleAll(wrongMove, (c) => writeReply(c, true, 0))).entries())
  console.log(`\n### ${wrongMove[at]!.id}\n\n${reply.status === "fulfilled" ? reply.value : `no result: ${reply.reason}`}`);
console.log(`\ncalls spent so far: ${callsSpent()}`);
