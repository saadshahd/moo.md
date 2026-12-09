import { execFile, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { Slop } from "../../slop.d.ts";
import { EMPTY, addFindings, chatReport, isRepoBound } from "../core/slop.ts";
import { readJson, stateDir, writeJson } from "./io.ts";
import type { Handler, Input } from "./io.ts";
import type { Judged } from "./judge.ts";

/** slop on agy. agy shows no band or pane, so a judge's findings reach the user as chat text, in the
 * next invocation after the judge finishes. Which files a turn touched comes from git: the files
 * that differ from the state recorded at the turn's first invocation. */

const run = promisify(execFile);
const JUDGE = fileURLToPath(new URL("./judge.ts", import.meta.url));

const root = (i: Input) => i.workspacePaths[0] ?? i.cwd;
const git = (cwd: string, ...args: string[]) =>
  run("git", ["-C", cwd, ...args]).then((r) => r.stdout);

/** Each repo-bound file git lists as changed, with a hash of its bytes: a file gone hashes as "gone". */
export async function snapshot(dir: string): Promise<Record<string, string>> {
  const top = (await git(dir, "rev-parse", "--show-toplevel")).trim();
  const entries = (await git(dir, "status", "--porcelain", "-z")).split("\0");
  const paths = entries
    .filter((e) => e && isRepoBound(e))
    .map((e) => e.slice(3));
  return Object.fromEntries(
    await Promise.all(
      paths.map(async (p) => [
        join(top, p),
        await readFile(join(top, p)).then(
          (b) => createHash("sha1").update(b).digest("hex"),
          () => "gone",
        ),
      ]),
    ),
  );
}

const baselinePath = (dir: string) => join(dir, "baseline.json");
const slopPath = (dir: string) => join(dir, "slop.json");
const judgedDir = (dir: string) => join(dir, "judged");

/** Records the repo's state at a turn's first invocation, and says what finished judges found. */
export const before: Handler = async (input) => {
  const dir = await stateDir(input);
  if (input.invocationNum === 0)
    await writeJson(
      baselinePath(dir),
      await snapshot(root(input)).catch(() => ({})),
    );
  const names = (await readdir(judgedDir(dir)).catch(() => [])).sort();
  let s = await readJson<Slop>(slopPath(dir), EMPTY);
  const texts: string[] = [];
  for (const name of names) {
    const file = join(judgedDir(dir), name);
    const { files, verdict }: Judged = await readJson(file, {
      files: [],
      verdict: { kind: "ran", found: [] },
    });
    await unlink(file);
    if (verdict.kind === "not run") {
      s = { ...s, unjudged: [...new Set([...s.unjudged, ...files])] };
      texts.push(`The slop judge did not run: ${verdict.why}`);
      continue;
    }
    const next = addFindings(
      {
        ...s,
        findings: [],
        unjudged: s.unjudged.filter((f) => !files.includes(f)),
      },
      verdict.found,
    );
    if (next.findings.length) texts.push(chatReport(next.findings));
    s = { ...next, findings: [] };
  }
  await writeJson(slopPath(dir), s);
  return texts;
};

/** Starts the judge on the files the turn touched, apart from the hook so the turn's end is not held. */
export const after: Handler = async (input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = await stateDir(input);
  const [now, then, s] = await Promise.all([
    snapshot(root(input)).catch(() => ({})),
    readJson<Record<string, string>>(baselinePath(dir), {}),
    readJson<Slop>(slopPath(dir), EMPTY),
  ]);
  await writeJson(baselinePath(dir), now);
  const files = [
    ...new Set([
      ...Object.keys(now).filter((p) => now[p] !== then[p]),
      ...s.unjudged,
    ]),
  ];
  if (files.length)
    spawn(
      process.execPath,
      [
        JUDGE,
        join(judgedDir(dir), `${Date.now()}.json`),
        root(input),
        ...files,
      ],
      { detached: true, stdio: "ignore" },
    ).unref();
  return [];
};
