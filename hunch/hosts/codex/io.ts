import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  failure,
  handlerTexts,
  readJson,
  readStdin,
  writeJson,
} from "../core/hook-io.ts";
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

/** Runs each handler the table names for the hook's event on its stdin and writes Codex's reply.
 * A hook fails open: a handler that throws costs only its own texts, any other error passes the
 * event on, and the failure shows. */
export async function run(
  table: Record<string, Record<string, Handler>>,
): Promise<void> {
  const raw = await readStdin();
  try {
    const input: Input = JSON.parse(raw);
    if (!input.session_id || !input.hook_event_name) {
      process.stdout.write("{}");
      return;
    }
    const handlers = process.env[CHECKING]
      ? {}
      : (table[input.hook_event_name] ?? {});
    const dir = await stateDir(input);
    const texts = await handlerTexts("hunch", handlers, (h) => h(input, dir));
    process.stdout.write(
      reply(
        input.hook_event_name,
        await unshown(dir, input, texts).catch(() => texts),
      ),
    );
  } catch (err) {
    process.stdout.write(
      JSON.stringify({ systemMessage: failure("hunch hooks", err) }),
    );
  }
}
