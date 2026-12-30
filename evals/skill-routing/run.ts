/**
 * Asks a small model which skill it would load for each frozen prompt, once with the descriptions
 * at a git ref and once with the working tree's, and compares the two. It runs on the local Claude
 * login: the child process never sees an API key.
 *
 *   bun evals/skill-routing/run.ts --before <git ref> [--runs 5] [--model haiku|sonnet]
 */
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { parseArgs, promisify } from "node:util";
import { listing, shippedSkills } from "../../site/tools/skill-listing.mts";
import { compare, parsePicks } from "./score.ts";
import type { Picks, Prompt } from "./score.ts";

const MODELS = ["haiku", "sonnet"];
const PROMPTS_PER_CALL = 10;
const CALLS_AT_ONCE = 6;

const { values } = parseArgs({
  options: {
    before: { type: "string" },
    runs: { type: "string", default: "5" },
    model: { type: "string", default: "haiku" },
  },
});
const runs = Number(values.runs);
if (!values.before) throw new Error("name the git ref to compare: --before <ref>");
if (!Number.isInteger(runs) || runs < 1) throw new Error("--runs takes a count from 1");
if (!MODELS.includes(values.model)) throw new Error(`--model takes ${MODELS.join(" or ")}`);

const prompts: Prompt[] = JSON.parse(
  readFileSync(new URL("prompts.json", import.meta.url), "utf8"),
);
const { ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN, ...env } = process.env;

const instructions = (skills: string) => `You are a coding agent. Before you answer a user, you may load one skill from this list:

${skills}

You will get user messages, each from a separate conversation and each opening with its id. For each, name the one skill you would load before answering, by its full plugin:name, or null when you would answer without one. Reply with one JSON object whose keys are the message ids as given and whose values are a skill or null, and nothing else.`;

async function ask(skills: string, batch: readonly Prompt[]): Promise<Picks> {
  const { stdout } = await promisify(execFile)(
    "claude",
    [
      ...["-p", "--model", values.model, "--system-prompt", instructions(skills)],
      ...["--tools", "", "--setting-sources", "", "--strict-mcp-config"],
      ...["--disable-slash-commands", "--no-session-persistence"],
      ...["--", batch.map((p) => `${p.id}: ${p.ask}`).join("\n\n")],
    ],
    { cwd: tmpdir(), env: { ...env, ENABLE_CLAUDEAI_MCP_SERVERS: "false" } },
  );
  return parsePicks(stdout, batch.map((p) => p.id));
}

/** The prompts in batches that differ between runs, so no prompt keeps the same neighbours. */
const batches = (run: number) => {
  const size = Math.ceil(prompts.length / PROMPTS_PER_CALL);
  return Array.from({ length: size }, (_, batch) =>
    prompts.filter((_, i) => (i + Math.floor(i / size) * run) % size === batch),
  );
};

const sides = [shippedSkills(values.before), shippedSkills()].map(listing);
const calls = sides.flatMap((skills, side) =>
  Array.from({ length: runs }, (_, run) =>
    batches(run).map((batch) => ({ side, run, skills, batch })),
  ).flat(),
);
console.log(`${calls.length} ${values.model} calls`);

const answers: { side: number; run: number; picks: Picks }[] = [];
for (let i = 0; i < calls.length; i += CALLS_AT_ONCE)
  answers.push(
    ...(await Promise.all(
      calls.slice(i, i + CALLS_AT_ONCE).map(async ({ side, run, skills, batch }) => ({
        side,
        run,
        picks: await ask(skills, batch),
      })),
    )),
  );

const picksOf = (side: number): Picks[] =>
  Array.from({ length: runs }, (_, run) =>
    Object.assign(
      {},
      ...answers.filter((a) => a.side === side && a.run === run).map((a) => a.picks),
    ),
  );
const [before, after] = [picksOf(0), picksOf(1)];
const { was, is, held, worse } = compare(prompts, before!, after!);

const chosen = (picks: Picks[], id: string) => picks.map((p) => p[id] ?? "none").join(", ");
for (const p of prompts)
  console.log(
    `${p.id} (${p.skill ?? "none"})\n  before: ${chosen(before!, p.id)}\n  after:  ${chosen(after!, p.id)}`,
  );
console.log(`recall: ${was.recall.toFixed(1)}% before, ${is.recall.toFixed(1)}% after`);
console.log(
  `false positives: ${was.falsePositives.toFixed(1)}% before, ${is.falsePositives.toFixed(1)}% after`,
);
if (worse.length)
  console.log(`worse: ${worse.map((p) => p.skill ?? `none on ${p.id}`).join(", ")}`);
process.exitCode = held ? 0 : 1;
