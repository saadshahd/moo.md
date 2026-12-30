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
import { JUDGING } from "../core/judge.ts";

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
  /** Set when a subagent, not the user's own session, raised the event. */
  agent_id?: string;
};

/** What one hook has to say: texts for the model, or for the user on an event that has no context.
 * `tell` gives a text to the user alone, on any event. */
export type Handler = (
  input: Input,
  dir: string,
  tell: (text: string) => void,
) => Promise<string[]>;

const CONTEXT_EVENTS = new Set(["SessionStart", "UserPromptSubmit"]);

export const reply = (
  event: string,
  texts: string[],
  notices: string[] = [],
): string => {
  const [context, messages] = CONTEXT_EVENTS.has(event)
    ? [texts, notices]
    : [[], [...texts, ...notices]];
  return JSON.stringify({
    ...(context.length && {
      hookSpecificOutput: {
        hookEventName: event,
        additionalContext: context.join("\n\n"),
      },
    }),
    ...(messages.length && { systemMessage: messages.join("\n\n") }),
  });
};

export async function stateDir(input: Input): Promise<string> {
  const dir = join(
    process.env.PLUGIN_DATA ?? join(tmpdir(), "hope-codex"),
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
    const handlers = process.env[JUDGING]
      ? {}
      : (table[input.hook_event_name] ?? {});
    const dir = await stateDir(input);
    const notices: string[] = [];
    const texts = await handlerTexts("hope", handlers, (h) =>
      h(input, dir, (text) => notices.push(text)),
    );
    const said = [...texts, ...notices];
    const fresh = await unshown(dir, input, said).catch(() => said);
    const isFresh = (text: string) => fresh.includes(text);
    process.stdout.write(
      reply(
        input.hook_event_name,
        texts.filter(isFresh),
        notices.filter(isFresh),
      ),
    );
  } catch (err) {
    process.stdout.write(
      JSON.stringify({ systemMessage: failure("hope hooks", err) }),
    );
  }
}
