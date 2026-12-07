import type { Args } from "claude-code";
import type { Redrawn } from "../hunch.d.ts";
import { within, type Wait } from "./redrawWait.ts";
import { headless, loud, PROSE_MAX, prose, redraw } from "./tend.tsx";
import type { TextKind } from "./textKinds.ts";

/* The redraw tend runs on a reply runs, once a turn ends, on each text the turn wrote for a person:
 * a Pad, a Todo, a doc, a commit message not yet pushed, a file sent as an Issue or PR body. The
 * hook writes the result back itself while the agent waits on the user, only where the text is as
 * tend read it; the agent's next prompt says which texts changed. No tool hook runs: the turn's own
 * tool calls are read once it ends, those a Code Mode script made included. */

type Use = { tool: string; input: Record<string, any>; text?: string };

export type Target =
  | { kind: "pad"; name: string }
  | { kind: "todo"; id: number }
  | { kind: "doc"; path: string; text?: string; send?: string }
  | { kind: "commit"; sha: string };

const ROUNDUP = "mcp__roundup__";
const PAD_TOOL = new RegExp(`^${ROUNDUP}pad_(create|write|append|appendSection)$`);
const TODO_TOOL = new RegExp(`^${ROUNDUP}todo_(create|update)$`);
const DOC_TOOLS = ["Write", "Edit"];
const DOC_TEXT: Record<string, string> = { Write: "content", Edit: "new_string" };
/** Docs written for agents, not people. */
const AGENT_DOC = /(^|\/)(skills|\.claude|memory)\/|(^|\/)CLAUDE\.md$/;
const COMMIT = /\bgit\s+commit\b/;
const COMMIT_LINE = /^\[[^\]]+ ([0-9a-f]{7,40})\]/m;
const GH = /\bgh\s+(issue|pr)\s+(create|comment|edit)\b/;
const BODY_FILE = /(?:--body-file|-F)[ =](\S+)/;
const GH_URL = /https:\/\/github\.com\/[^\s#]+/;
/** The sent text's own edit command, by what was sent. */
const SEND: Record<string, (kind: string, url: string, path: string) => string> = {
  create: (kind, url, path) => `gh ${kind} edit ${url} --body-file ${path}`,
  edit: (kind, url, path) => `gh ${kind} edit ${url} --body-file ${path}`,
  comment: (kind, url, path) => `gh ${kind} comment ${url} --edit-last --body-file ${path}`,
};

const json = (text?: string): Record<string, any> => {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return {};
  }
};

/** The texts a turn's tool calls wrote for a person, each once. */
export function targets(uses: Use[]): Target[] {
  const found = uses.flatMap((u): Target[] => {
    const { tool, input, text } = u;
    if (PAD_TOOL.test(tool)) {
      const name = json(text).name ?? input.name;
      return name ? [{ kind: "pad", name }] : [];
    }
    if (TODO_TOOL.test(tool)) {
      const id = json(text).id ?? input.id;
      return id ? [{ kind: "todo", id }] : [];
    }
    if (DOC_TOOLS.includes(tool)) {
      const path = String(input.file_path);
      return path.endsWith(".md") && !AGENT_DOC.test(path)
        ? [{ kind: "doc", path, text: input[DOC_TEXT[tool] as string] }]
        : [];
    }
    if (tool !== "Bash") return [];
    const command = String(input.command);
    const sha = COMMIT.test(command) ? text?.match(COMMIT_LINE)?.[1] : undefined;
    if (sha) return [{ kind: "commit", sha }];
    const sent = command.match(GH);
    const path = command.match(BODY_FILE)?.[1];
    const url = text?.match(GH_URL)?.[0];
    return sent && path && url
      ? [{ kind: "doc", path, send: SEND[sent[2] as string]!(sent[1] as string, url, path) }]
      : [];
  });
  return [...new Map(found.map((t) => [JSON.stringify(t), t])).values()];
}

/** What a text keeps for agents: the folded `For Agents` section a Pad ends on stays as written. */
const AGENT_TAIL = /\n*<details>\s*<summary>For Agents<\/summary>[\s\S]*$/;

/** The text redrawn with fewer words under its kind's rule, or undefined where it holds too little prose to save anything or no pass shortened it. */
export async function redrawText($: any, text: string, kind: TextKind) {
  const tail = text.match(AGENT_TAIL)?.[0] ?? "";
  const head = text.slice(0, text.length - tail.length);
  if (prose(head).length <= PROSE_MAX) return undefined;
  const { step } = await redraw($, head, [], kind);
  return step.kind === "show" ? step.pass.text + tail : undefined;
}

/** A trailer block a commit ends on: `Refs`, `Co-Authored-By` and the like stay as written. */
const TRAILERS = /\n\n((?:[A-Za-z][\w-]*: .+\n?)+)$/;

/** A commit message as subject, body and trailers. */
export function commitParts(message: string) {
  const text = message.trim();
  const trailers = text.match(TRAILERS)?.[1] ?? "";
  const rest = text.slice(0, text.length - trailers.length).trim();
  const [subject = "", ...body] = rest.split("\n");
  return { subject, body: body.join("\n").trim(), trailers: trailers.trim() };
}

/** What the next prompt says of the texts a turn's redraw changed or left. */
export function noteLine({ redrew, left }: Redrawn): string {
  return [
    redrew.length ? `tend redrew ${redrew.join(", ")}; read each before you edit it.` : "",
    left.length ? `tend left ${left.join(", ")} as written: changed after tend read it.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

type Outcome = { redrew: string } | { left: string };
type Source = { text: string; put: (text: string) => Promise<Outcome> };

async function run($: any, argv: string[], stdin?: string) {
  const r = await $.process.run(argv, stdin === undefined ? {} : { stdin });
  if (r.exitCode !== 0)
    throw new Error(`${argv.slice(0, 3).join(" ")}: ${r.stderr.trim() || `exit ${r.exitCode}`}`);
  return r.stdout as string;
}

function rup($: any, ...argv: string[]) {
  return run($, ["rup", ...argv]);
}

function git($: any, ...argv: string[]) {
  return run($, ["git", ...argv]);
}

/** The pad as tend reads it, written back only while its revision stands. */
async function padSource($: any, t: Extract<Target, { kind: "pad" }>): Promise<Source | undefined> {
  const read = async () => json(await rup($, "pad", "read", t.name, "--json"));
  const pad = await read();
  if (pad.visibility !== "shown") return undefined;
  const label = `Pad "${t.name}"`;
  return {
    text: pad.text,
    put: async (text) => {
      if ((await read()).revision !== pad.revision) return { left: label };
      await run(
        $,
        ["rup", "pad", "write", t.name, "-", "--expected-revision", String(pad.revision), "--expected-incarnation", pad.incarnation],
        text,
      );
      return { redrew: label };
    },
  };
}

/** The todo's body, written back only while it is as read. */
async function todoSource($: any, t: Extract<Target, { kind: "todo" }>): Promise<Source | undefined> {
  const read = async () => json(await rup($, "todo", "get", String(t.id), "--json"));
  const todo = await read();
  const label = `Todo ${t.id}`;
  return {
    text: todo.body,
    put: async (text) => {
      if ((await read()).body !== todo.body) return { left: label };
      await rup($, "todo", "update", String(t.id), "--body", text);
      return { redrew: label };
    },
  };
}

/** The text a doc holds once, written back only while the file is as read. */
async function docSource($: any, t: Extract<Target, { kind: "doc" }>): Promise<Source | undefined> {
  const file = (await $.fs.exists(t.path)) ? ((await $.fs.read(t.path)) as string) : "";
  const text = t.text ?? file;
  if (!text || file.split(text).length !== 2) return undefined;
  return {
    text,
    put: async (next) => {
      if ((await $.fs.read(t.path)) !== file) return { left: t.path };
      await $.fs.write(t.path, file.replace(text, () => next));
      return { redrew: t.send ? `${t.path} (send it: ${t.send})` : t.path };
    },
  };
}

/** The body of a commit still unpushed and still HEAD, amended with its subject and trailers as written. */
async function commitSource($: any, t: Extract<Target, { kind: "commit" }>): Promise<Source | undefined> {
  const head = (await git($, "rev-parse", "HEAD")).trim();
  const pushed = (await git($, "branch", "-r", "--contains", "HEAD")).trim();
  if (!head.startsWith(t.sha) || pushed) return undefined;
  const { subject, body, trailers } = commitParts(await git($, "log", "-1", "--format=%B"));
  return {
    text: body,
    put: async (text) => {
      if ((await git($, "rev-parse", "HEAD")).trim() !== head) return { left: `commit ${t.sha}` };
      const message = [subject, text, trailers].filter(Boolean).join("\n\n");
      await run($, ["git", "commit", "--amend", "--only", "-F", "-"], message);
      return { redrew: `commit ${t.sha}` };
    },
  };
}

async function source($: any, t: Target): Promise<Source | undefined> {
  switch (t.kind) {
    case "pad":
      return padSource($, t);
    case "todo":
      return todoSource($, t);
    case "doc":
      return docSource($, t);
    case "commit":
      return commitSource($, t);
  }
}

/** The kind of text a target holds: an Issue or PR body is a doc with a command that sends it. */
const kindOf = (t: Target): TextKind => (t.kind === "doc" && t.send ? "issue" : t.kind);

/** One text redrawn and written back, within the longest wait; its outcome, or undefined where the text stays as written. */
async function redrawTarget($: any, t: Target, wait: Wait): Promise<Outcome | undefined> {
  return within($, wait.maxMs, async (live) => {
    const from = await source($, t);
    const text = from && (await redrawText($, from.text, kindOf(t)));
    return from && text && live() ? from.put(text) : undefined;
  });
}

const REDRAWN = { plugin: "hunch", key: "redrawn" } as const;

/** The session's tool calls since its user's last prompt. */
async function turnUses($: any): Promise<Use[]> {
  const rows = (await $.session.messages()) as {
    role: string;
    toolUses?: Use[];
    toolResults?: unknown[];
  }[];
  const from = rows.findLastIndex((m) => m.role === "user" && !m.toolResults?.length) + 1;
  return rows.slice(from).flatMap((m) => m.toolUses ?? []);
}

async function redrawAll($: any, wait: Wait) {
  const done = (
    await Promise.all((targets(await turnUses($))).filter((t) => wait.kinds[kindOf(t)]).map((t) => redrawTarget($, t, wait)))
  ).filter((o): o is Outcome => o !== undefined);
  if (!done.length) return;
  const { value } = await $.state.get(REDRAWN);
  const kept = (value as Redrawn | undefined) ?? { redrew: [], left: [] };
  await $.state.set(REDRAWN, {
    redrew: [...kept.redrew, ...done.flatMap((o) => ("redrew" in o ? [o.redrew] : []))],
    left: [...kept.left, ...done.flatMap((o) => ("left" in o ? [o.left] : []))],
  });
}

/** After a turn of the session's own: each text the turn wrote for a person, redrawn past the turn's end. */
export async function redrawTurnEnd($: any, e: Args<"turn.complete">, wait: Wait) {
  if (e.agentId || wait.off || (await headless($))) return;
  loud($, "redraw", redrawAll($, wait));
}

/** At a prompt: what the agent reads beside it of the texts tend changed, once. */
export async function redrawEnter($: any): Promise<string[]> {
  const { value } = await $.state.get(REDRAWN);
  const kept = value as Redrawn | undefined;
  if (!kept?.redrew.length && !kept?.left.length) return [];
  await $.state.set(REDRAWN, { redrew: [], left: [] });
  return [noteLine(kept)];
}
