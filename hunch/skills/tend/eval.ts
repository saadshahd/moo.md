#!/usr/bin/env bun
/**
 * Measures the card's `draft` key and its quoting facts on real past turns, in three steps that share one
 * folder outside the repo (the cases hold the user's words):
 *
 *   bun hunch/skills/tend/eval.ts extract <folder>            writes all.jsonl from ~/.claude/projects
 *   bun hunch/skills/tend/eval.ts sample <folder>             writes cases.jsonl: the first case of each of 40 sessions
 *   bun hunch/skills/tend/eval.ts run <folder> [--limit <n>]  replays each case twice in a clean-room `claude -p`
 *   bun hunch/skills/tend/eval.ts score <folder>              counts from the runs, by script
 *
 * A case is a turn (sidechain lines skipped) in which a skill of `CARD_SKILLS` that asks for `CARD_FORMAT`
 * was asked for a card and the reply's card held facts. A replay gets the session's user turns up to the
 * case and the card's ask, never the original reply: once with `CARD_FORMAT_BEFORE`, once with today's.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { Glob } from "bun";

// tend.tsx imports a JSX runtime that only exists inside Claude Code; the card reader needs none.
Bun.plugin({
  name: "jsx-stub",
  setup(b) {
    for (const m of ["react/jsx-dev-runtime", "react/jsx-runtime"])
      b.module(m, () => ({
        exports: { jsxDEV() {}, jsx() {}, jsxs() {}, Fragment: null },
        loader: "object",
      }));
  },
});
const { latestCard, CARD_FORMAT, CARD_SKILLS } = await import("../../hooks/tend.tsx");

/** The ask as it stood before the `draft` key and the quoting facts: the baseline of the measure. */
const CARD_FORMAT_BEFORE = `End your reply with a \`\`\`card JSON block of what it settled; omit unchanged keys, [] clears a list:
{"facts":["…"],"questions":[{"q":"…","options":["…"]}]}
facts: what the user should carry forward — durable, in plain words, no file paths, tool steps or change details; one that settles a choice names what lost. questions: every question still open; the user's next prompt closes them all, so restate any still open.
The user cites items by 1-based position: \`fact 2: …\`, \`q1: <option> — …\`.`;
const ASKS = { before: CARD_FORMAT_BEFORE, after: CARD_FORMAT } as const;
const ASK_MARKER = CARD_FORMAT.split("\n")[0].split(";")[0];
const FACT_SKILLS = [...CARD_SKILLS].filter(([, format]) => format === CARD_FORMAT).map(([name]) => name);

const USAGE = "usage: eval.ts extract|sample|run|score <folder> [--limit <n>]";
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { limit: { type: "string" }, concurrency: { type: "string", default: "4" } },
});
const [command, folder] = positionals;
if (!folder || !["extract", "sample", "run", "score"].includes(command ?? "")) throw new Error(USAGE);
const dir = resolve(folder);
mkdirSync(dir, { recursive: true });
const ALL = join(dir, "all.jsonl");
const CASES = join(dir, "cases.jsonl");
const RUNS = join(dir, "runs");

type Case = {
  id: string;
  /** The session's user turns up to the case, oldest first. */
  turns: string[];
  factCount: number;
};

const textOf = (content: unknown): string =>
  typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.filter((b) => b?.type === "text").map((b) => b.text).join("\n")
      : "";

const isPrompt = (d: any) =>
  d.message?.role === "user" &&
  !d.isMeta &&
  !(Array.isArray(d.message.content) && d.message.content.some((b: any) => b.type === "tool_result"));

const namesSkill = (line: string) =>
  FACT_SKILLS.some((s) => line.includes(`"skill":"${s}"`) || line.includes(`<command-name>/${s}</command-name>`));

/** Each file's turns: a turn runs from one user prompt to the next; a case is one that was asked for a
 * card by a fact-card skill and answered with a card that has facts. */
async function extract() {
  const cases: Case[] = [];
  for await (const file of new Glob(`${homedir()}/.claude/projects/*/*.jsonl`).scan({ dot: true })) {
    const session = file.split("/").at(-1)!.slice(0, 8);
    const turns: string[] = [];
    let turn: { lines: string[]; replies: string[] } | undefined;
    const close = () => {
      if (!turn) return;
      const joined = turn.lines.join("\n");
      const facts = latestCard([{ role: "assistant", text: turn.replies.join("\n") }]).facts ?? [];
      if (joined.includes(ASK_MARKER) && namesSkill(joined) && facts.length)
        cases.push({ id: `${session}-${turns.length}`, turns: [...turns], factCount: facts.length });
    };
    for (const line of readFileSync(file, "utf8").split("\n")) {
      let d: any;
      try {
        d = JSON.parse(line);
      } catch {
        continue;
      }
      if (d.isSidechain) continue;
      if (isPrompt(d)) {
        close();
        turns.push(textOf(d.message.content).trim().slice(0, 2000));
        turn = { lines: [line], replies: [] };
      } else if (turn) {
        turn.lines.push(line);
        if (d.message?.role === "assistant") turn.replies.push(textOf(d.message.content));
      }
    }
    close();
  }
  writeFileSync(ALL, cases.map((c) => JSON.stringify(c)).join("\n") + "\n");
  console.log(`${cases.length} cases in ${new Set(cases.map((c) => c.id.split("-")[0])).size} sessions`);
}

/** Replaying all of them costs too much: each session's first case, the sessions in a fixed hash order. */
const SESSIONS = 40;
const hash = (s: string) => parseInt(new Bun.CryptoHasher("sha256").update(s).digest("hex").slice(0, 8), 16);
function sample() {
  const all: Case[] = readFileSync(ALL, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const first = new Map<string, Case>();
  for (const c of all) first.set(c.id.split("-")[0], first.get(c.id.split("-")[0]) ?? c);
  const picked = [...first.entries()].sort((a, b) => hash(a[0]) - hash(b[0])).slice(0, SESSIONS).map(([, c]) => c);
  writeFileSync(CASES, picked.map((c) => JSON.stringify(c)).join("\n") + "\n");
  console.log(`${picked.length} cases`);
}

const cases = (): Case[] =>
  readFileSync(CASES, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

const KEPT_PROMPT_CHARS = 60_000;
/** What a replay is told: the session's user turns, the newest last within a size cap, then the ask. */
function promptFor(c: Case, ask: string): string {
  const kept: string[] = [];
  let size = 0;
  for (const t of [...c.turns].reverse()) {
    size += t.length;
    if (size > KEPT_PROMPT_CHARS && kept.length) break;
    kept.unshift(t);
  }
  return `A user and you are working in a session. Their messages so far, oldest first:

${kept.map((t, i) => `<message ${i + 1}>\n${t}\n</message>`).join("\n\n")}

Reply to their last message.

${ask}`;
}

async function replay(c: Case, ask: string): Promise<string> {
  const proc = Bun.spawn(
    [
      "claude", "-p", promptFor(c, ask),
      "--setting-sources", "",
      "--strict-mcp-config",
      "--no-session-persistence",
      "--tools", "",
      "--max-turns", "2",
    ],
    {
      env: { ...process.env, ENABLE_CLAUDEAI_MCP_SERVERS: "false", CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" },
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  const out = await new Response(proc.stdout).text();
  await proc.exited;
  return out;
}

async function run() {
  const todo = cases()
    .slice(0, values.limit ? Number(values.limit) : undefined)
    .flatMap((c) => (Object.keys(ASKS) as (keyof typeof ASKS)[]).map((arm) => ({ c, arm })))
    .filter(({ c, arm }) => !existsSync(join(RUNS, arm, `${c.id}.txt`)));
  for (const arm of Object.keys(ASKS)) mkdirSync(join(RUNS, arm), { recursive: true });
  const width = Number(values.concurrency);
  for (let i = 0; i < todo.length; i += width)
    await Promise.all(
      todo.slice(i, i + width).map(async ({ c, arm }) => {
        writeFileSync(join(RUNS, arm, `${c.id}.txt`), await replay(c, ASKS[arm]));
      }),
    );
  console.log(`${todo.length} runs`);
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0;
};
const QUOTED = /"([^"\n]+)"|“([^”\n]+)”/g;
const quotesIn = (fact: string) => [...fact.matchAll(QUOTED)].map((m) => m[1] ?? m[2]);
const squash = (s: string) => s.replace(/\s+/g, " ").trim();

function score() {
  for (const arm of Object.keys(ASKS)) {
    const facts: { id: string; fact: string }[] = [];
    const drafts: { id: string; draft: string }[] = [];
    let ran = 0;
    let withFacts = 0;
    const unfound: { id: string; span: string }[] = [];
    let spans = 0;
    let quoting = 0;
    for (const c of cases()) {
      const f = join(RUNS, arm, `${c.id}.txt`);
      if (!Object.keys(ASKS).every((a) => existsSync(join(RUNS, a, `${c.id}.txt`)))) continue;
      ran++;
      const card = latestCard([{ role: "assistant", text: readFileSync(f, "utf8") }]);
      if (card.facts?.length) withFacts++;
      if (card.draft) drafts.push({ id: c.id, draft: card.draft });
      const said = squash(c.turns.join("\n"));
      for (const fact of card.facts ?? []) {
        facts.push({ id: c.id, fact });
        const found = quotesIn(fact);
        if (found.length) quoting++;
        for (const span of found) {
          spans++;
          if (!said.includes(squash(span))) unfound.push({ id: c.id, span });
        }
      }
    }
    const lengths = facts.map((x) => x.fact.length);
    console.log(`${arm}: ${ran} runs, ${withFacts} with facts, ${facts.length} facts (${(facts.length / Math.max(withFacts, 1)).toFixed(1)} per card), median fact ${median(lengths)} chars, ${quoting} facts quote, ${spans} spans, ${unfound.length} not verbatim in the user turns, ${drafts.length} cards with a draft`);
    for (const u of unfound) console.log(`  not verbatim: ${u.id}: ${u.span}`);
    for (const d of drafts) console.log(`  draft: ${d.id}: ${d.draft}`);
  }
}

if (command === "extract") await extract();
else if (command === "sample") sample();
else if (command === "run") await run();
else score();
