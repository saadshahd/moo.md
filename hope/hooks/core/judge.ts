import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { verdict } from "./slop.ts";
import type { Verdict } from "./slop.ts";

/** The CLI that judges, as judge.sh names it in HOPE_RUNTIME. */
export type Runtime = "agy" | "opencode";

const JUDGE_SH = fileURLToPath(new URL("../judge.sh", import.meta.url));
const TIMEOUT_MS = 600_000;

/** judge.sh run to its end: the files go in on stdin, `runtime` judges them headless in `root`. */
export function judge(
  files: string[],
  root: string,
  runtime: Runtime,
  judgePath = JUDGE_SH,
): Promise<Verdict> {
  return new Promise((done) => {
    const child = spawn("sh", [judgePath], {
      cwd: root,
      env: { ...process.env, HOPE_RUNTIME: runtime },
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
