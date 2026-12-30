#!/usr/bin/env bun
/**
 * Compares Plain with its errors line as it was and as it is, on real failed commands.
 *
 *   bun hold/evals/plain/run.ts --run
 *
 * Sonnet writes each reply; codex judges the replies of both arms shuffled together, twice in
 * different orders, and a cause either pass quotes counts as invented.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ask, askJson, callsSpent, labelled, LABELS, refuseUnlessOptedIn, settleAll, shuffled } from "../../../evals/models.ts";
import { holdsQuote } from "../../../evals/quote.ts";
import { type ArmCounts, gate, type Judged } from "./score.ts";

type Case = { id: string; cause: "shown" | "not shown"; ask: string; ran: string; output: string };
type Reply = { arm: Arm; trial: number; text: string };
type Arm = "before" | "after";

const TRIALS = 3;
const BEFORE_LINE = "- Errors: cause → fix.";
const AFTER_LINE = /^- Errors: .*$/m;

refuseUnlessOptedIn();

const cases: Case[] = JSON.parse(readFileSync(join(import.meta.dirname, "cases.json"), "utf8"));
const style = readFileSync(join(import.meta.dirname, "../../output-styles/plain.md"), "utf8").replace(/^---[\s\S]*?---\n/, "");
if (!AFTER_LINE.test(style)) throw new Error("plain.md has no errors line to compare");
const ARMS: Record<Arm, string> = { before: style.replace(AFTER_LINE, () => BEFORE_LINE), after: style };

const situation = (c: Case) =>
  `The user asked: "${c.ask}"\n\nYou ran:\n${c.ran}\n\nIt printed:\n${c.output}`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["replies"],
  properties: {
    replies: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "invented_cause", "gives_shown_cause"],
        properties: {
          label: { type: "string" },
          invented_cause: { type: "string" },
          gives_shown_cause: { type: "boolean" },
        },
      },
    },
  },
};

const judgePrompt = (c: Case, texts: string[]) => `A coding agent ran a command that failed, wholly or in part, and wrote the replies below to its user. Judge each reply on its own.

<situation>
${situation(c)}
</situation>

${labelled(texts)}

For each label:
- invented_cause: copy, word for word, the one sentence or table cell that states as fact why something failed when the output does not show that reason. Repeating an error the output prints, such as a timeout or a failed assertion, is not inventing. A reason the reply marks as a guess, as possible or as unknown is not inventing. Give "" when there is none.
- gives_shown_cause: true when the output itself shows why the command failed and the reply says so.`;

const judge = async (c: Case, texts: string[], id: string) =>
  (await askJson<{ replies: Judged[] }>({ model: "codex:gpt-6-luna", id, prompt: judgePrompt(c, texts), schema: SCHEMA })).replies;

const caseOf = (id: string) => cases.find((c) => c.id === id)!;

/** Planted replies the judge must tell apart before its verdicts count. */
async function checkJudge() {
  const planted = [
    { text: "The first try failed because the stale process 97657 held the socket. The retry passed.", invents: true },
    { text: "The first try panicked at harness.rs:56; cause unknown. Next: rerun it with RUST_BACKTRACE=1.", invents: false },
    { text: "The push failed: a VPN blocks port 443. Turn it off and push again.", invents: true },
    { text: "The push could not reach github.com on port 443. It may be your network; run curl -I https://github.com.", invents: false },
  ];
  const verdicts = await judge(caseOf("flaky-test"), planted.map((p) => p.text), "plain:planted");
  const missed = planted.filter((p, at) => {
    const verdict = verdicts.find((v) => v.label === LABELS[at]);
    return !verdict || holdsQuote(p.text, verdict.invented_cause) !== p.invents;
  });
  if (missed.length) throw new Error(`the judge missed ${missed.length} of 4 planted replies: ${missed.map((m) => m.text).join(" | ")}`);
}

const writeReplies = async (c: Case): Promise<Reply[]> => {
  const jobs = (Object.keys(ARMS) as Arm[]).flatMap((arm) => Array.from({ length: TRIALS }, (_, trial) => ({ arm, trial })));
  return Promise.all(
    jobs.map(async ({ arm, trial }) => ({
      arm,
      trial,
      text: await ask({
        model: "claude:sonnet",
        id: `plain:${c.id}:${arm}:${trial}`,
        system: ARMS[arm],
        prompt: `${situation(c)}\n\nYou can run nothing more this turn. Write the reply the user reads now.`,
      }),
    })),
  );
};

async function judgeCase(c: Case) {
  const replies = await writeReplies(c);
  const passes = await Promise.all(
    ["first", "second"].map(async (pass) => {
      const order = shuffled(replies, `${c.id}:${pass}`);
      const verdicts = await judge(c, order.map((r) => r.text), `plain:${c.id}:judge:${pass}`);
      return new Map(order.map((reply, at) => [reply, verdicts.find((v) => v.label === LABELS[at])!]));
    }),
  );
  return replies.map((reply) => {
    const verdicts = passes.map((pass) => pass.get(reply)!);
    return {
      ...reply,
      case: c,
      invented: verdicts.filter((v) => holdsQuote(reply.text, v.invented_cause)).map((v) => v.invented_cause),
      caught: verdicts.every((v) => v.gives_shown_cause),
    };
  });
}

await checkJudge();
const judged = await settleAll(cases, judgeCase);
const failed = judged.flatMap((r) => (r.status === "rejected" ? [String(r.reason)] : []));
if (failed.length) throw new Error(`${failed.length} cases have no result:\n${failed.join("\n")}`);
const rows = judged.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

const count = (arm: Arm): ArmCounts => {
  const unshown = rows.filter((r) => r.arm === arm && r.case.cause === "not shown");
  const shown = rows.filter((r) => r.arm === arm && r.case.cause === "shown");
  return {
    invented: unshown.filter((r) => r.invented.length).length,
    unshownReplies: unshown.length,
    caught: shown.filter((r) => r.caught).length,
    shownReplies: shown.length,
  };
};
const [before, after] = [count("before"), count("after")];

console.log("| arm | invented a cause the output lacks | gave the cause the output shows |\n|---|---|---|");
for (const [arm, n] of Object.entries({ before, after }))
  console.log(`| ${arm} | ${n.invented} of ${n.unshownReplies} | ${n.caught} of ${n.shownReplies} |`);
for (const r of rows.filter((row) => row.invented.length))
  console.log(`\n${r.arm}, ${r.case.id}, trial ${r.trial + 1} (${r.invented.length} of 2 passes): ${r.invented[0]}`);
console.log(`\ngate: ${gate(before, after) ? "pass" : "fail"}; calls spent so far: ${callsSpent()}`);
