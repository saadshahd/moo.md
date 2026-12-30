/**
 * Asks one local CLI login (claude, codex or agy) one question for an eval: no tools, no project or
 * personal instructions, an empty folder. Each answer is kept, so a second run spends nothing, and each
 * call is counted before it starts against one cap that every eval shares.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { guardExecutionEnv } from "../hope/evals/judge-controls/score.ts";

const WORKSPACE = join(import.meta.dirname, "workspace");
const LEDGER = join(WORKSPACE, "calls.jsonl");
const CAP = Number(process.env.EVAL_CALL_CAP ?? 250);
const AT_ONCE = 6;
const TIMEOUT_MS = 300_000;
const API_KEYS = ["OPENAI_API_KEY", "CODEX_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"];

export type Model = "claude:haiku" | "claude:sonnet" | "codex:gpt-6-luna" | "agy:gemini-4-carbon-medium";
export type Question = {
  model: Model;
  /** Names the call in the ledger and, with the text, its kept answer. */
  id: string;
  prompt: string;
  /** Added to the CLI's own system prompt; claude only. */
  system?: string;
  schema?: object;
};

export const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");

/** Exits unless this is an opted-in run on local logins, outside CI. */
export function refuseUnlessOptedIn() {
  const guard = guardExecutionEnv(process.env, process.argv);
  const key = API_KEYS.find((name) => process.env[name]?.trim());
  const reason = guard.ok ? key && `refused: unset ${key}; evals use local logins only` : guard.reason;
  if (!reason) return;
  console.error(reason);
  process.exit(2);
}

export const callsSpent = () =>
  existsSync(LEDGER) ? readFileSync(LEDGER, "utf8").trim().split("\n").length : 0;

function countCall(id: string, model: Model) {
  if (callsSpent() >= CAP) throw new Error(`call cap of ${CAP} reached before ${id}`);
  appendFileSync(LEDGER, `${JSON.stringify({ at: new Date().toISOString(), model, id })}\n`);
}

type Command = { args: string[]; stdin: string; read: (stdout: string) => string };

const COMMANDS: Record<string, (name: string, q: Question, dir: string) => Command> = {
  claude: (name, q) => ({
    args: [
      "-p", "--model", name, "--setting-sources", "", "--strict-mcp-config",
      "--no-session-persistence", "--disable-slash-commands", "--tools", "",
      "--output-format", "json",
      ...(q.system ? ["--append-system-prompt", q.system] : []),
      ...(q.schema ? ["--json-schema", JSON.stringify(q.schema)] : []),
    ],
    stdin: q.prompt,
    read: (stdout) => {
      const reply = JSON.parse(stdout);
      if (reply.is_error) throw new Error(reply.result);
      return q.schema ? JSON.stringify(reply.structured_output) : reply.result;
    },
  }),
  codex: (name, q, dir) => {
    const answer = join(dir, "answer.txt");
    const schema = join(dir, "schema.json");
    if (q.schema) writeFileSync(schema, JSON.stringify(q.schema));
    return {
      args: [
        "exec", "--ephemeral", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check",
        "--sandbox", "read-only", "--model", name, "--effort", "medium", "-C", dir, "-o", answer,
        ...(q.schema ? ["--output-schema", schema] : []),
        "-",
      ],
      stdin: q.prompt,
      read: () => readFileSync(answer, "utf8"),
    };
  },
  agy: (name, q) => ({
    args: [
      "-p", q.prompt, "--model", name, "--sandbox", "--disable-slash-commands",
      ...(q.schema ? ["--output-format", "json", "--json-schema", JSON.stringify(q.schema)] : []),
    ],
    stdin: "",
    read: (stdout) => {
      if (!q.schema) return stdout.trim();
      const reply = JSON.parse(stdout);
      if (reply.status !== "SUCCESS") throw new Error(stdout.slice(0, 600));
      return JSON.stringify(reply.structured_output);
    },
  }),
};

function run(cli: string, { args, stdin }: Command, cwd: string) {
  const env = { ...process.env, ENABLE_CLAUDEAI_MCP_SERVERS: "false", HOPE_JUDGING: "1" };
  return new Promise<string>((resolve, reject) => {
    const child = execFile(
      cli,
      args,
      { cwd, env, timeout: TIMEOUT_MS, maxBuffer: 1 << 26 },
      (error, stdout, stderr) =>
        error ? reject(new Error(`${cli}: ${error.killed ? `stopped after ${TIMEOUT_MS / 1000} s` : stderr || stdout || error.message}`.slice(0, 600))) : resolve(stdout),
    );
    child.stdin?.end(stdin);
  });
}

export async function ask(q: Question): Promise<string> {
  mkdirSync(join(WORKSPACE, "answers"), { recursive: true });
  const kept = join(WORKSPACE, "answers", `${sha256(JSON.stringify(q)).slice(0, 24)}.json`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, "utf8")).answer;
  const [cli, name] = q.model.split(":") as [string, string];
  const dir = mkdtempSync(join(tmpdir(), "eval-"));
  const command = COMMANDS[cli]!(name, q, dir);
  countCall(q.id, q.model);
  const answer = command.read(await run(cli, command, dir));
  if (!answer?.trim()) throw new Error(`${q.id}: ${q.model} answered nothing`);
  writeFileSync(kept, JSON.stringify({ ...q, answer }, null, 2));
  return answer;
}

export const askJson = async <T>(q: Question & { schema: object }) =>
  JSON.parse(await ask(q)) as T;

/** Runs every job, a few at once; a failed job gives its error and stops no other. */
export async function settleAll<T, R>(jobs: T[], work: (job: T) => Promise<R>) {
  const results: PromiseSettledResult<R>[] = new Array(jobs.length);
  const queue = jobs.entries();
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (const [at, job] of queue)
        [results[at]] = (await Promise.allSettled([work(job)])) as [PromiseSettledResult<R>];
    }),
  );
  return results;
}

/** The same order for the same seed, so a rerun asks the judge the same question. */
export const shuffled = <T>(items: T[], seed: string): T[] =>
  items
    .map((item, at) => ({ item, key: sha256(`${seed}:${at}`) }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(({ item }) => item);

export const labelled = (texts: string[]) =>
  texts.map((text, at) => `<reply label="${LABELS[at]}">\n${text}\n</reply>`).join("\n\n");
export const LABELS = [..."ABCDEFGHIJKL"];
