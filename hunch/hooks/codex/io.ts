import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHECKING } from "../core/unsaid-check.ts";

/** Codex's side of a hook: what it sends on stdin and what it accepts on stdout. Plain Node, so a
 * work machine needs only `node`. State lives in the plugin's data folder, one folder per session,
 * since Codex's transcript format is internal. */

export type Input = {
  session_id: string;
  cwd: string;
  hook_event_name: "SessionStart" | "UserPromptSubmit" | "Stop" | string;
  source?: string;
  prompt?: string;
  last_assistant_message?: string | null;
};

/** What one hook has to say: texts for the model, or for the user on an event that has no context. */
export type Handler = (input: Input, dir: string) => Promise<string[]>;

const CONTEXT_EVENTS = new Set(["SessionStart", "UserPromptSubmit"]);

export const reply = (event: string, texts: string[]): string => {
  if (!texts.length) return "{}";
  const text = texts.join("\n\n");
  return JSON.stringify(
    CONTEXT_EVENTS.has(event)
      ? {
          hookSpecificOutput: { hookEventName: event, additionalContext: text },
        }
      : { systemMessage: text },
  );
};

export async function stateDir(input: Input): Promise<string> {
  const dir = join(
    process.env.PLUGIN_DATA ?? join(tmpdir(), "hunch-codex"),
    input.session_id,
  );
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function readJson<T>(path: string, empty: T): Promise<T> {
  return readFile(path, "utf8").then(JSON.parse, () => empty);
}

export const writeJson = (path: string, value: unknown) =>
  writeFile(path, JSON.stringify(value));

/** `texts` not yet shown in this context window, recorded as shown. A session start, compaction
 * included, opens a new window; a resumed session keeps its old one. */
export async function unshown(
  dir: string,
  input: Input,
  texts: string[],
): Promise<string[]> {
  const path = join(dir, "shown.json");
  const shown =
    input.hook_event_name === "SessionStart" && input.source !== "resume"
      ? []
      : await readJson<string[]>(path, []);
  const fresh = texts.filter((t) => !shown.includes(t));
  await writeJson(path, [...shown, ...fresh]);
  return fresh;
}

const failure = (name: string, err: unknown) =>
  `hunch ${name} hook failed, so it is off for this event: ${err instanceof Error ? err.message : err}`;

/** Runs each handler the table names for the hook's event on its stdin and writes Codex's reply.
 * A hook fails open: a handler that throws costs only its own texts, and its failure shows once. */
export async function run(
  table: Record<string, Record<string, Handler>>,
): Promise<void> {
  const input: Input = JSON.parse(await readStdin());
  const handlers = process.env[CHECKING]
    ? {}
    : (table[input.hook_event_name] ?? {});
  const dir = await stateDir(input);
  const results = await Promise.allSettled(
    Object.values(handlers).map((h) => h(input, dir)),
  );
  const names = Object.keys(handlers);
  const texts = results.flatMap((r, i) =>
    r.status === "fulfilled" ? r.value : [failure(names[i]!, r.reason)],
  );
  process.stdout.write(
    reply(
      input.hook_event_name,
      await unshown(dir, input, texts).catch(() => texts),
    ),
  );
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}
