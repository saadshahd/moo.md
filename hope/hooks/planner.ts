import type { PluginOptions, Register } from "claude-code";
import { update } from "claude-code";
import type { Ask } from "../state.d.ts";
import {
  UNSTARTED,
  answered,
  plan,
  skillLine,
  tasteIn,
} from "../hosts/core/planner.ts";
import type { Brief, NamedText } from "../hosts/core/planner.ts";
import { passOn, showFailure } from "./fail-open.ts";
import { isSdkSkipped } from "./sdk.ts";

/** Before a message the user sent enters, a model reads it with the ask so far and may add advice
 * beside it. `$.model` answers without a session, so no hook hears the planner's own call. */

const ASK = { plugin: "hope", key: "ask" } as const;
const USER_SENT = {
  origin: [{ kind: "composer" }, { kind: "bridge" }, { kind: "sdk" }],
} as const;
const MAX_TOKENS = 1024;

type Message = {
  role: string;
  text: string;
  toolUses: {
    tool: string;
    input: Record<string, unknown>;
    isError?: true;
  }[];
};

// ---- pure ----

/** What the agent last said after the newest message of `ask`. */
export function lastReply(messages: Message[], ask: Ask): string | undefined {
  const newest = ask.turns.at(-1);
  const at = messages.findLastIndex(
    (m) => newest && m.role === "user" && m.text.includes(newest.text),
  );
  if (at < 0) return undefined;
  return messages
    .slice(at + 1)
    .findLast((m) => m.role === "assistant" && m.text.trim())?.text;
}

/** Each file the agent wrote, with the text it wrote there; an edit adds its new lines. */
export function filesIn(messages: Message[]): NamedText[] {
  const written = messages
    .flatMap((m) => m.toolUses)
    .filter((u) => !u.isError && ["Write", "Edit"].includes(u.tool))
    .reduce((files, { tool, input }) => {
      const path = String(input.file_path);
      const before = files.get(path);
      const text = String(tool === "Write" ? input.content : input.new_string);
      return files.set(
        path,
        tool === "Edit" && before
          ? `${before}\n[then changed to]\n${text}`
          : text,
      );
    }, new Map<string, string>());
  return [...written].map(([path, text]) => ({
    name: path.split("/").at(-1)!,
    text,
  }));
}

// ---- effects ----

async function readAll($: any, paths: string[]): Promise<string[]> {
  return Promise.all(paths.map((path) => $.fs.read(path)));
}

/** The memory files beside each index the session loaded. */
async function memories($: any, indexes: string[]): Promise<NamedText[]> {
  const folders = indexes.map((path) => path.slice(0, path.lastIndexOf("/")));
  const listed: { folder: string; name: string }[][] = await Promise.all(
    folders.map(async (folder) =>
      (await $.fs.list(folder))
        .filter((f: { name: string }) => f.name.endsWith(".md"))
        .map((f: { name: string }) => ({ folder, name: f.name })),
    ),
  );
  const found = listed.flat();
  const texts = await readAll(
    $,
    found.map(({ folder, name }) => `${folder}/${name}`),
  );
  return found.map(({ name }, i) => ({ name, text: texts[i]! }));
}

async function briefOf($: any): Promise<Brief> {
  const { context } = await $.session.usage({ breakdown: "summary" });
  const loaded: { path: string; type: string }[] =
    context.breakdown?.memoryFiles ?? [];
  const pathsOf = (...types: string[]) =>
    loaded.filter((f) => types.includes(f.type)).map((f) => f.path);
  const [standing, project, taste, commands] = await Promise.all([
    readAll($, pathsOf("Managed", "User")),
    readAll($, pathsOf("Project", "Local")),
    memories($, pathsOf("AutoMem")),
    $.command.list(),
  ]);
  return {
    standing: standing.join("\n\n"),
    project: project.join("\n\n"),
    taste: tasteIn(taste),
    skills: commands
      .filter((c: { source: string }) => c.source !== "builtin")
      .map((c: { name: string; description: string }) =>
        skillLine(c.name, c.description),
      )
      .join("\n"),
  };
}

async function complete(
  $: any,
  { planner_model, planner_timeout }: PluginOptions,
  system: string,
  prompt: string,
): Promise<string> {
  const reply = await $.model.complete({
    model: planner_model,
    system,
    prompt,
    maxTokens: MAX_TOKENS,
    effort: "low",
    timeoutMs: Number(planner_timeout) * 1000,
  });
  if (reply.isAnswered) return reply.text;
  throw new Error(
    reply.reason === "aborted"
      ? `no reply within ${planner_timeout} s`
      : `the model call failed: ${reply.reason} ${reply.status ?? ""}`.trim(),
  );
}

export const register: Register = (on, options) => {
  if (!options.planner) return;

  on("prompt.submit", USER_SENT, async ($, e, next) => {
    try {
      if (await isSdkSkipped($, e.origin.kind)) return next(e);
      const messages: Message[] = await $.session.messages();
      const { value = UNSTARTED } = await $.state.get(ASK);
      const { ask, context, failure } = await plan(
        {
          ask: answered(value, lastReply(messages, value)),
          message: e.text,
          files: filesIn(messages),
          brief: () => briefOf($),
        },
        (system, prompt) => complete($, options, system, prompt),
      );
      await update($, ASK, () => ask, { lasts: "transcript" });
      if (failure) showFailure($, "planner", failure);
      if (context) e = { ...e, context: [...(e.context ?? []), context] };
    } catch (err) {
      showFailure($, "planner", err);
    }
    return next(e);
  }).catch(($, e, next) => passOn($, e, next));
};
