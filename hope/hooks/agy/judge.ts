import { spawn } from "node:child_process";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { verdict } from "../core/slop.ts";
import type { Verdict } from "../core/slop.ts";

/** A judge run's file: the verdict, and the files it judged. */
export type Judged = { files: string[]; verdict: Verdict };

const JUDGE_SH = fileURLToPath(new URL("../judge.sh", import.meta.url));
const TIMEOUT_MS = 600_000;

/** judge.sh on agy, run to its end: the files go in on stdin, `agy -p` judges them in `root`. */
export function judge(
  files: string[],
  root: string,
  judgePath = JUDGE_SH,
): Promise<Verdict> {
  return new Promise((done) => {
    const child = spawn("sh", [judgePath], {
      cwd: root,
      env: { ...process.env, HOPE_RUNTIME: "agy" },
      timeout: TIMEOUT_MS,
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => err.push(c));
    child.on("error", (e) =>
      done({ kind: "not run", why: `judge.sh did not start: ${e.message}` }),
    );
    child.on("close", (code) =>
      done(
        verdict({
          exitCode: code ?? 1,
          stdout: Buffer.concat(out).toString(),
          stderr: Buffer.concat(err).toString(),
        }),
      ),
    );
    child.stdin.end(files.join("\n") + "\n");
  });
}

/** Writes the run whole, so a reader never sees half of it. */
export async function keep(path: string, judged: Judged): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, JSON.stringify(judged));
  await rename(`${path}.tmp`, path);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [path, root, ...files] = process.argv.slice(2);
  await keep(path!, { files, verdict: await judge(files, root!) });
}
