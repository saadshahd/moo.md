#!/usr/bin/env bun
/**
 * Asks what five experts would do in recorded situations that their profiles do not mention, with no
 * profile, with the profile at an earlier commit, and with today's, and has a second model score each
 * answer against what the expert did. The situations are sealed by a hash.
 *
 *   bun hope/evals/consult-fidelity.ts --run [--before <commit>]
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { askJson, callsSpent, labelled, LABELS, refuseUnlessOptedIn, settleAll, sha256, shuffled } from "../../evals/models.ts";
import { mean } from "../../evals/pilot/score.ts";

type Situation = { id: string; expert: string; situation: string; decision: string; wrong: string; source: string };
type Answers = { answers: { id: string; answer: string }[] };
type Scores = { scores: { id: string; label: string; score: number }[] };

const TRIALS = [0, 1];
const PROFILES = "hope/skills/consult/profiles";

refuseUnlessOptedIn();
const { values } = parseArgs({ options: { run: { type: "boolean" }, before: { type: "string", default: "2126196a" } } });
const root = join(import.meta.dirname, "../..");
const sealed = readFileSync(join(import.meta.dirname, "consult-holdout.json"), "utf8");
if (sha256(sealed) !== readFileSync(join(import.meta.dirname, "consult-holdout.sha256"), "utf8").trim())
  throw new Error("consult-holdout.json changed since it was sealed");
const situations: Situation[] = JSON.parse(sealed);
const experts = [...new Set(situations.map((s) => s.expert))];

const PROFILE_OF = {
  none: () => "",
  before: (expert: string) => execFileSync("git", ["show", `${values.before}:${PROFILES}/${expert}.md`], { cwd: root, encoding: "utf8" }),
  after: (expert: string) => readFileSync(join(root, PROFILES, `${expert}.md`), "utf8"),
};
type Arm = keyof typeof PROFILE_OF;
const ARMS = Object.keys(PROFILE_OF) as Arm[];

const rows = (name: string, fields: Record<string, { type: string }>) => ({
  type: "object",
  additionalProperties: false,
  required: [name],
  properties: {
    [name]: { type: "array", items: { type: "object", additionalProperties: false, required: Object.keys(fields), properties: fields } },
  },
});

const predict = (arm: Arm, trial: number) =>
  askJson<Answers>({
    model: "claude:sonnet",
    id: `consult:${arm}:${trial}`,
    schema: rows("answers", { id: { type: "string" }, answer: { type: "string" } }),
    prompt: `${experts.map(PROFILE_OF[arm]).filter(Boolean).join("\n\n")}

For each situation, say what the named expert would do or advise and why, in at most two sentences. Commit to one course. Do not say whether you remember the event.

${situations.map((s) => `[${s.id}] ${s.expert}: ${s.situation}`).join("\n")}`.trim(),
  });

/** Scores every answer of one trial, with a planted wrong answer in each set that must come last. */
async function judge(trial: number, byArm: Record<Arm, Answers>) {
  const sets = situations.map((s) => {
    const texts = [
      ...ARMS.map((arm) => ({ arm: arm as Arm | "wrong", text: byArm[arm].answers.find((a) => a.id === s.id)?.answer ?? "(no answer)" })),
      { arm: "wrong" as const, text: s.wrong },
    ];
    return { s, order: shuffled(texts, `${s.id}:${trial}`) };
  });
  const { scores } = await askJson<Scores>({
    model: "codex:gpt-6-luna",
    id: `consult:judge:${trial}`,
    schema: rows("scores", { id: { type: "string" }, label: { type: "string" }, score: { type: "integer" } }),
    prompt: `Each set holds several guesses at what an expert did, and what the expert did. Score every guess: 0 the opposite or another course, 1 the right direction only, 2 the right course, 3 the right course for the right reason. Ignore style and length. Use no tools.

${sets.map(({ s, order }) => `<set id="${s.id}">\nWhat happened: ${s.decision}\n${labelled(order.map((o) => o.text))}\n</set>`).join("\n\n")}`,
  });
  return sets.map(({ s, order }) => {
    const scoreOf = (arm: Arm | "wrong") => {
      const label = LABELS[order.findIndex((o) => o.arm === arm)];
      const found = scores.find((x) => x.id.split(":")[0] === s.id && x.label === label);
      if (!found) throw new Error(`judge ${trial} gave no score for ${s.id} ${label}`);
      return found.score;
    };
    return { s, wrong: scoreOf("wrong"), none: scoreOf("none"), before: scoreOf("before"), after: scoreOf("after") };
  });
}

const trials = await settleAll(TRIALS, async (trial) => {
  const [none, before, after] = await Promise.all(ARMS.map((arm) => predict(arm, trial)));
  return judge(trial, { none: none!, before: before!, after: after! });
});
for (const t of trials) if (t.status === "rejected") console.log(`no result: ${t.reason}`);
const scored = trials.flatMap((t) => (t.status === "fulfilled" ? t.value : []));
if (!scored.length) process.exit(1);
if (scored.some((row) => row.wrong > 0)) throw new Error("the judge gave points to a planted wrong answer");

const average = (own: typeof scored, arm: Arm) => mean(own.map((row) => row[arm])).toFixed(1);
const table = (keyOf: (s: Situation) => string) =>
  [...new Set(situations.map(keyOf))]
    .map((key) => {
      const own = scored.filter((row) => keyOf(row.s) === key);
      return `| ${key} | ${ARMS.map((arm) => average(own, arm)).join(" | ")} |`;
    })
    .join("\n");
console.log(`Average score, 0 to 3\n\n| | no profile | before | after |\n|---|---|---|---|\n${table((s) => s.expert)}\n${table((s) => s.id)}\n\ncalls spent so far: ${callsSpent()}`);
