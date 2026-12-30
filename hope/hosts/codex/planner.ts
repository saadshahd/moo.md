import { spawn } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { failure, isSdkSkipped, readJson, writeJson } from "../core/hook-io.ts";
import { JUDGING } from "../core/judge.ts";
import { findGitRoot, memoryDir } from "../core/memory.ts";
import {
  UNSTARTED,
  answered,
  descriptionIn,
  plan,
  skillLine,
  tasteIn,
} from "../core/planner.ts";
import type { Brief, NamedText } from "../core/planner.ts";
import type { Handler, Input } from "./io.ts";

/** The planner on Codex: `codex exec` answers with the sign-in the user already has. Off unless
 * HOPE_PLANNER is 1. HOPE_PLANNER_MODEL names the model, else Codex picks its own default, and
 * HOPE_PLANNER_TIMEOUT the seconds a message waits. */

const {
  HOPE_PLANNER,
  HOPE_PLANNER_MODEL,
  HOPE_PLANNER_TIMEOUT = "10",
} = process.env;

const HOPE_SKILLS = fileURLToPath(new URL("../../skills", import.meta.url));

/** One snake_case element around the whole message: Codex or another agent wrote it, not the user. */
const NOTICE = /^<([a-z]+(?:_[a-z]+)+)\b[^>]*>[^]*<\/\1>$/;

const askPath = (dir: string) => join(dir, "ask.json");

const isUsers = (input: Input) =>
  HOPE_PLANNER === "1" &&
  !isSdkSkipped() &&
  !input.agent_id &&
  !NOTICE.test(input.prompt?.trim() ?? "");

/** The model's reply to `prompt`, from a run that keeps no session, reads no user config and so
 * loads no plugin, and has hope's hooks inert. */
function complete(cwd: string, prompt: string): Promise<string> {
  const model = HOPE_PLANNER_MODEL ? ["-m", HOPE_PLANNER_MODEL] : [];
  return new Promise((done, fail) => {
    const child = spawn(
      "codex",
      [
        "exec",
        "--ephemeral",
        "--ignore-user-config",
        "--ignore-rules",
        "--skip-git-repo-check",
        ...["-s", "read-only"],
        ...["-c", 'model_reasoning_effort="low"'],
        ...model,
        "-",
      ],
      {
        cwd,
        env: { ...process.env, [JUDGING]: "1" },
        timeout: Number(HOPE_PLANNER_TIMEOUT) * 1000,
      },
    );
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => err.push(c));
    child.on("error", fail);
    child.on("close", (code) => {
      if (code === 0) return done(Buffer.concat(out).toString());
      const why = Buffer.concat(err).toString().trim().split("\n").at(-1);
      fail(
        new Error(
          child.killed
            ? `no reply within ${HOPE_PLANNER_TIMEOUT} s`
            : `codex exited ${code}: ${why}`,
        ),
      );
    });
    child.stdin.on("error", () => {});
    child.stdin.end(prompt);
  });
}

const textOf = (path: string) => readFile(path, "utf8").catch(() => "");

const joined = async (paths: string[]) =>
  (await Promise.all(paths.map(textOf))).filter(Boolean).join("\n\n");

const namesIn = (folder: string) => readdir(folder).catch(() => []);

/** The folders Codex reads instructions from: the repo's root down to `cwd`. */
function foldersTo(cwd: string): string[] {
  const root = findGitRoot(cwd) ?? cwd;
  const below = relative(root, cwd).split(sep).filter(Boolean);
  return [root, ...below.map((_, i) => join(root, ...below.slice(0, i + 1)))];
}

async function memories(cwd: string): Promise<NamedText[]> {
  const folder = memoryDir(cwd);
  if (!folder) return [];
  const names = (await namesIn(folder)).filter((n) => n.endsWith(".md"));
  return Promise.all(
    names.map(async (name) => ({
      name,
      text: await textOf(join(folder, name)),
    })),
  );
}

/** One line per skill in `folders`; a name found twice keeps its first. */
async function skillsIn(folders: string[]): Promise<string> {
  const found = await Promise.all(
    folders.map(async (folder) =>
      (await namesIn(folder)).map((name) => join(folder, name)),
    ),
  );
  const byName = new Map(
    found
      .flat()
      .reverse()
      .map((path) => [basename(path), path]),
  );
  const lines = await Promise.all(
    [...byName].map(async ([name, path]) => {
      const description = descriptionIn(await textOf(join(path, "SKILL.md")));
      return description ? [skillLine(name, description)] : [];
    }),
  );
  return lines.flat().join("\n");
}

async function briefOf(cwd: string): Promise<Brief> {
  const codexHome = process.env.CODEX_HOME ?? join(homedir(), ".codex");
  const [standing, project, taste, skills] = await Promise.all([
    textOf(join(codexHome, "AGENTS.md")),
    joined(foldersTo(cwd).map((folder) => join(folder, "AGENTS.md"))),
    memories(cwd),
    skillsIn([
      ...foldersTo(cwd).map((folder) => join(folder, ".agents", "skills")),
      join(homedir(), ".agents", "skills"),
      HOPE_SKILLS,
    ]),
  ]);
  return { standing, project, taste: tasteIn(taste), skills };
}

/** Advice on the user's message, when it starts or changes the ask. */
export const planBefore: Handler = async (input, dir, tell) => {
  if (!isUsers(input) || !input.prompt) return [];
  const planned = await plan(
    {
      ask: await readJson(askPath(dir), UNSTARTED),
      message: input.prompt,
      files: [],
      brief: () => briefOf(input.cwd),
    },
    (system, prompt) => complete(dir, `${system}\n${prompt}`),
  );
  await writeJson(askPath(dir), planned.ask);
  if (planned.failure) tell(failure("hope planner", planned.failure));
  return planned.context ? [planned.context] : [];
};

/** Keeps what the agent last said, for the planner to read with the next message. */
export const planAfter: Handler = async (input, dir) => {
  if (!isUsers(input)) return [];
  const ask = await readJson(askPath(dir), UNSTARTED);
  await writeJson(
    askPath(dir),
    answered(ask, input.last_assistant_message ?? undefined),
  );
  return [];
};
