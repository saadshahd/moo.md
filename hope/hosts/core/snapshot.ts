import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { isRepoBound } from "./slop.ts";

const run = promisify(execFile);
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
