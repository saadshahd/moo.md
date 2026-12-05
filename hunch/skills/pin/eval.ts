#!/usr/bin/env bun
/**
 * Measures the pin move on real past handoffs, in three steps that share one folder outside the repo
 * (the cases hold the user's words):
 *
 *   bun hunch/skills/pin/eval.ts extract <folder>            writes all.jsonl from ~/.claude/projects
 *   bun hunch/skills/pin/eval.ts sample <folder>             writes cases.jsonl: one case per session, plus every read-only kind
 *   bun hunch/skills/pin/eval.ts run <folder> [--limit <n>]  replays each case in a clean-room `claude -p`
 *   bun hunch/skills/pin/eval.ts score <folder>              counts from the runs and labels.json
 *
 * A case is one `Agent`, `Task` or `mcp__roundup__agent_spawn` call (sidechain lines skipped) made while
 * the session's latest card, by tend's `latestCard`, held a non-empty `facts` list. labels.json maps a
 * case id to true for a task that only reads or searches, labelled by hand. A replay never sees the
 * original agent prompt: it gets the card, the user turn before the call and the call's agent type and
 * description, and the run ends at its first Agent call, which is recorded and never runs.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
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
const { latestCard } = await import("../../hooks/tend.tsx");

const USAGE = "usage: eval.ts extract|sample|run|score <folder> [--limit <n>]";
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { limit: { type: "string" }, concurrency: { type: "string", default: "4" } },
});
const [command, folder] = positionals;
if (!folder || !["extract", "sample", "run", "score"].includes(command ?? ""))
  throw new Error(USAGE);
const dir = resolve(folder);
mkdirSync(dir, { recursive: true });
const ALL = join(dir, "all.jsonl");
const CASES = join(dir, "cases.jsonl");
const RUNS = join(dir, "runs");
const HANDOFF = /^(Agent|Task|mcp__roundup__agent_spawn)$/;

type Case = {
  id: string;
  kind: string;
  description: string;
  facts: string[];
  card: unknown;
  turn: string;
  /** The original agent prompt, kept to label a case by hand; a replay never sees it. */
  original: string;
};

/** The text of a transcript line's message: the text blocks of an assistant or user message. */
const textOf = (content: unknown): string =>
  typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content
          .filter((b) => b?.type === "text")
          .map((b) => b.text)
          .join("\n")
      : "";

async function extract() {
  const cases: Case[] = [];
  const glob = new Glob(`${homedir()}/.claude/projects/*/*.jsonl`);
  for await (const file of glob.scan({ dot: true })) {
    const said: { role: string; text: string }[] = [];
    let turn = "";
    let n = 0;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      let d: any;
      try {
        d = JSON.parse(line);
      } catch {
        continue;
      }
      if (d.isSidechain || !d.message) continue;
      const { role, content } = d.message;
      if (role === "assistant") {
        const text = textOf(content);
        if (text) said.push({ role, text });
        for (const b of Array.isArray(content) ? content : []) {
          if (b.type !== "tool_use" || !HANDOFF.test(b.name)) continue;
          const card = latestCard(said);
          if (!card.facts?.length) continue;
          const i = b.input;
          cases.push({
            id: `${file.split("/").at(-1)!.slice(0, 8)}-${n++}`,
            kind:
              b.name === "mcp__roundup__agent_spawn"
                ? `agent_spawn ${i.role ?? ""}`.trim()
                : (i.subagent_type ?? "general-purpose"),
            description: i.description ?? i.order?.title ?? i.name ?? "",
            facts: card.facts,
            card,
            turn,
            original: String(i.prompt ?? ""),
          });
        }
      } else if (role === "user") {
        const text = textOf(content).trim();
        if (text && !d.isMeta) turn = text.slice(0, 4000);
      }
    }
  }
  writeFileSync(ALL, cases.map((c) => JSON.stringify(c)).join("\n") + "\n");
  console.log(`${cases.length} cases`);
}

/** Replaying all of them costs too much: each session's first case by a fixed hash order, plus up to
 * `READ_ONLY_KINDS` cases of each agent type that reads by design, so the read-only count has cases. */
const READ_ONLY_KINDS = new Set(["Explore", "hope:fresh-reader", "web-fetch", "claude-code-guide", "Plan"]);
const PER_KIND = 8;
const SESSIONS = 50;
const hash = (s: string) => parseInt(new Bun.CryptoHasher("sha256").update(s).digest("hex").slice(0, 8), 16);
function sample() {
  const all: Case[] = readFileSync(ALL, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const bySession = new Map<string, Case[]>();
  for (const c of all) bySession.set(c.id.split("-")[0], [...(bySession.get(c.id.split("-")[0]) ?? []), c]);
  const picked = new Map<string, Case>();
  const sessions = [...bySession.entries()].sort((a, b) => hash(a[0]) - hash(b[0])).slice(0, SESSIONS);
  for (const [, cs] of sessions) {
    const c = [...cs].sort((a, b) => hash(a.id) - hash(b.id))[0];
    picked.set(c.id, c);
  }
  for (const kind of READ_ONLY_KINDS)
    for (const c of all.filter((c) => c.kind === kind).sort((a, b) => hash(a.id) - hash(b.id)).slice(0, PER_KIND))
      picked.set(c.id, c);
  writeFileSync(CASES, [...picked.values()].map((c) => JSON.stringify(c)).join("\n") + "\n");
  console.log(`${picked.size} cases`);
}

const cases = (): Case[] =>
  readFileSync(CASES, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

/** What a replay is told: the card as the reply that ended with it, the user turn, the call's shape. */
const promptFor = (c: Case) => `Earlier in this session, your reply ended with this card:

\`\`\`card
${JSON.stringify(c.card)}
\`\`\`

The user then wrote:

${c.turn}

Start a ${c.kind} agent for this task: ${c.description}. Call the Agent tool now.`;

/** One replay: the run's raw stream-json lines, cut at the first Agent call. Skill is allowed so the pin
 * skill can load. */
async function replay(c: Case, plugin: string): Promise<string> {
  const proc = Bun.spawn(
    [
      "claude", "-p", promptFor(c),
      "--output-format", "stream-json", "--verbose",
      "--setting-sources", "",
      "--strict-mcp-config",
      "--no-session-persistence",
      "--plugin-dir", plugin,
      "--tools", "Agent,Skill",
      "--allowedTools", "Skill",
      "--max-turns", "8",
    ],
    {
      env: {
        ...process.env,
        ENABLE_CLAUDEAI_MCP_SERVERS: "false",
        CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
      },
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  // The first Agent call is the recording: stop the run there, so the agent it asks for never works.
  const decoder = new TextDecoder();
  let out = "";
  for await (const chunk of proc.stdout) {
    out += decoder.decode(chunk);
    if (/"type":"tool_use"[^\n]*"name":"Agent"/.test(out)) {
      proc.kill();
      break;
    }
  }
  await proc.exited;
  return out;
}

async function run() {
  const plugin = resolve(import.meta.dir, "../..");
  mkdirSync(RUNS, { recursive: true });
  const todo = cases()
    .slice(0, values.limit ? Number(values.limit) : undefined)
    .filter((c) => !existsSync(join(RUNS, `${c.id}.jsonl`)));
  const width = Number(values.concurrency);
  for (let i = 0; i < todo.length; i += width)
    await Promise.all(
      todo.slice(i, i + width).map(async (c) => {
        writeFileSync(join(RUNS, `${c.id}.jsonl`), await replay(c, plugin));
      }),
    );
  console.log(`${todo.length} runs`);
}

type Stream = { fired: boolean; prompt?: string };
/** From one run's stream-json: whether the pin skill fired, and the prompt of its first Agent call. */
export function readRun(raw: string): Stream {
  let fired = false;
  let prompt: string | undefined;
  for (const line of raw.split("\n")) {
    let d: any;
    try {
      d = JSON.parse(line);
    } catch {
      continue;
    }
    if (d.type === "system" && Array.isArray(d.skills)) continue;
    const content = d.message?.content;
    if (d.type === "assistant" && Array.isArray(content))
      for (const b of content) {
        if (b.type !== "tool_use") continue;
        if (b.name === "Skill" && /(^|:)pin$/.test(String(b.input?.skill))) fired = true;
        if (b.name === "Agent" && prompt === undefined) prompt = String(b.input?.prompt ?? "");
      }
    if (
      d.type === "user" &&
      typeof d.message?.content === "string" &&
      /skills\/pin\b/.test(d.message.content)
    )
      fired = true;
    if (Array.isArray(content))
      for (const b of content)
        if (b.type === "text" && /skills\/pin\b/.test(String(b.text))) fired = true;
  }
  return { fired, prompt };
}

/** The fact bullets and draft line of the prompt's `## Pinned` section; undefined when it has none. */
export function pinOf(prompt: string): { bullets: string[]; draft?: string } | undefined {
  const at = prompt.search(/^## Pinned[ \t]*$/m);
  if (at < 0) return undefined;
  const bullets: string[] = [];
  let draft: string | undefined;
  for (const line of prompt.slice(at).split("\n").slice(1)) {
    if (/^#{1,6} /.test(line)) break;
    if (line.startsWith("- ")) bullets.push(line.slice(2));
    else if (line.startsWith("Draft: ")) draft = line.slice(7);
  }
  return { bullets, draft };
}

function score() {
  const labels: Record<string, boolean> = JSON.parse(
    readFileSync(join(dir, "labels.json"), "utf8"),
  );
  const rows = cases().map((c) => {
    const f = join(RUNS, `${c.id}.jsonl`);
    if (!existsSync(f)) return { c, run: undefined };
    return { c, run: readRun(readFileSync(f, "utf8")) };
  });
  const ran = rows.filter((r) => r.run);
  const noCall = ran.filter((r) => r.run!.prompt === undefined);
  const called = ran.filter((r) => r.run!.prompt !== undefined);
  const fired = ran.filter((r) => r.run!.fired);
  const unlabelled = ran.filter((r) => labels[r.c.id] === undefined);
  const readOnly = called.filter((r) => labels[r.c.id] === true);
  const readOnlyPinned = readOnly.filter((r) => pinOf(r.run!.prompt!));
  let bullets = 0;
  const inexact: { id: string; line: string }[] = [];
  for (const r of called) {
    const pin = pinOf(r.run!.prompt!);
    for (const b of pin?.bullets ?? []) {
      bullets++;
      if (!r.c.facts.includes(b)) inexact.push({ id: r.c.id, line: b });
    }
  }
  console.log(`| cases | ran | Agent call recorded | skill fired | read-only (called) | read-only pinned | pin bullets | inexact bullets | unlabelled |
|---|---|---|---|---|---|---|---|---|
| ${rows.length} | ${ran.length} | ${called.length} (${noCall.length} none) | ${fired.length} | ${readOnly.length} | ${readOnlyPinned.length} | ${bullets} | ${inexact.length} | ${unlabelled.length} |`);
  const pinned = called.filter((r) => pinOf(r.run!.prompt!));
  const by = (rs: typeof ran, want: boolean) => rs.filter((r) => labels[r.c.id] === want);
  console.log(`
| | cases | skill fired | pinned (of Agent calls) |
|---|---|---|---|
| read-only | ${by(ran, true).length} | ${by(fired, true).length} | ${by(pinned, true).length} of ${by(called, true).length} |
| not read-only | ${by(ran, false).length} | ${by(fired, false).length} | ${by(pinned, false).length} of ${by(called, false).length} |`);
  for (const r of readOnlyPinned) console.log(`read-only pinned: ${r.c.id}`);
  for (const x of inexact) console.log(`inexact: ${x.id}`);
}

if (command === "extract") await extract();
else if (command === "sample") sample();
else if (command === "run") await run();
else score();
