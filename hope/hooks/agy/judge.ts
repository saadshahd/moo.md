import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { judge } from "../core/judge.ts";
import type { Judged } from "../core/slop.ts";

/** Writes the run whole, so a reader never sees half of it. */
export async function keep(path: string, judged: Judged): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, JSON.stringify(judged));
  await rename(`${path}.tmp`, path);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [path, root, ...files] = process.argv.slice(2);
  await keep(path!, { files, verdict: await judge(files, root!, "agy") });
}
