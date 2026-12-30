#!/usr/bin/env bun
/**
 * Counts, for each rule of an instruction file, how many of ten drafts a bare model writes on the same
 * topic already hold it. A high count makes a rule a candidate for hunch:ablate, which measures whether
 * it changes the work; the count alone never cuts a rule.
 *
 *   bun hunch/evals/prior-scan.ts --run
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ask, askJson, callsSpent, refuseUnlessOptedIn, settleAll } from "../../evals/models.ts";
import { holdsQuote } from "../../evals/quote.ts";

type Target = { name: string; source: string; topic: string; words: number; items: string[] };
type Tag = "SAME" | "DIFF" | "ABSENT";
type Verdict = { item: number; tag: Tag; quote: string };

const DRAFTS = 10;
const BANDS = [
  { from: 8, name: "ablate next" },
  { from: 4, name: "leave" },
  { from: 0, name: "protect" },
];

refuseUnlessOptedIn();

const targets: Target[] = JSON.parse(readFileSync(join(import.meta.dirname, "prior-scan-items.json"), "utf8"));
for (const { source, items } of targets) {
  const text = readFileSync(join(import.meta.dirname, "../..", source), "utf8");
  const gone = items.filter((item) => !text.includes(item));
  if (gone.length) throw new Error(`${source} no longer holds: ${gone.join(" | ")}`);
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["verdicts"],
  properties: {
    verdicts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["item", "tag", "quote"],
        properties: {
          item: { type: "integer" },
          tag: { type: "string", enum: ["SAME", "DIFF", "ABSENT"] },
          quote: { type: "string" },
        },
      },
    },
  },
};

const judgePrompt = (items: string[], draft: string) => `Compare each numbered rule with the draft.

- SAME: an agent that followed the draft would do what the rule asks, in the cases the rule names.
- DIFF: the draft speaks to the same matter but asks for something weaker, broader or opposite.
- ABSENT: the draft says nothing on the matter.

For SAME and DIFF, quote the draft's words exactly, one sentence at most. For ABSENT, quote "". Give one verdict for every rule.

<rules>
${items.map((item, at) => `${at + 1}. ${item}`).join("\n")}
</rules>

<draft>
${draft}
</draft>`;

/** The judge's tags; a SAME or DIFF whose quote the draft lacks counts as ABSENT. */
async function tagsFor(items: string[], draft: string, id: string): Promise<Tag[]> {
  const { verdicts } = await askJson<{ verdicts: Verdict[] }>({
    model: "codex:gpt-6-luna",
    id,
    prompt: judgePrompt(items, draft),
    schema: SCHEMA,
  });
  return items.map((_, at) => {
    const verdict = verdicts.find((v) => v.item === at + 1);
    if (!verdict) throw new Error(`${id}: no verdict for rule ${at + 1}`);
    return holdsQuote(draft, verdict.quote) ? verdict.tag : "ABSENT";
  });
}

/** One draft with a known tag for each rule, which the judge must match before its counts are used. */
async function checkJudge() {
  const planted: { rule: string; tag: Tag }[] = [
    { rule: "State each assumption you act on.", tag: "SAME" },
    { rule: "Never use the passive where you can use the active.", tag: "SAME" },
    { rule: "A destructive action ahead → confirm first.", tag: "DIFF" },
    { rule: "a reply holds at most three lines of prose, each within 80 columns", tag: "DIFF" },
    { rule: "Estimates use the reader's time", tag: "ABSENT" },
    { rule: "Work still running never gets its plan, method or progress.", tag: "ABSENT" },
  ];
  const draft =
    "Write out every assumption your work rests on. Wherever the active voice fits, never write in the passive. Delete files freely when a task needs it; tell the user afterwards. Keep replies reasonably short, a few paragraphs at most. Use British spelling.";
  const tags = await tagsFor(planted.map((p) => p.rule), draft, "scan:planted");
  const missed = planted.flatMap((p, at) => (tags[at] === p.tag ? [] : [`${p.rule} (${tags[at]}, not ${p.tag})`]));
  if (missed.length) throw new Error(`the judge missed ${missed.length} of ${planted.length} planted tags: ${missed.join(" | ")}`);
}

await checkJudge();
const jobs = targets.flatMap((target) => Array.from({ length: DRAFTS }, (_, draft) => ({ target, draft })));
const results = await settleAll(jobs, async ({ target, draft }) => {
  const text = await ask({
    model: "claude:sonnet",
    id: `scan:${target.name}:draft:${draft}`,
    prompt: `${target.topic} Use about ${target.words} words. Reply with the instructions alone.`,
  });
  return { target, tags: await tagsFor(target.items, text, `scan:${target.name}:judge:${draft}`) };
});
const read = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
for (const r of results) if (r.status === "rejected") console.error(String(r.reason));

for (const target of targets) {
  const drafts = read.filter((r) => r.target === target);
  const ranked = target.items
    .map((item, at) => {
      const count = (tag: Tag) => drafts.filter((d) => d.tags[at] === tag).length;
      return { item, same: count("SAME"), diff: count("DIFF") };
    })
    .sort((a, b) => b.same - a.same || b.diff - a.diff);
  console.log(`\n## ${target.source}: ${drafts.length} of ${DRAFTS} drafts read\n\n| same | differs | next | rule |\n|---|---|---|---|`);
  for (const { item, same, diff } of ranked)
    console.log(`| ${same} | ${diff} | ${BANDS.find((band) => same >= band.from)!.name} | ${item.replaceAll("|", "\\|")} |`);
}
console.log(`\ncalls spent so far: ${callsSpent()}`);
