import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Input } from "./io.ts";
import { after, before } from "./slop.ts";

const recorded = async (name: string): Promise<Input> =>
  JSON.parse(
    await readFile(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"),
  );

const FINDING = "a.txt:1 | Never write foo | the word foo appears";

async function session(agy: string) {
  const dir = await mkdtemp(join(tmpdir(), "hope-"));
  const git = (...args: string[]) =>
    execFileSync("git", [
      "-c",
      "user.email=t@t",
      "-c",
      "user.name=t",
      "-C",
      dir,
      ...args,
    ]);
  git("init", "-q");
  await writeFile(join(dir, "a.txt"), "one\n");
  git("add", "a.txt");
  git("commit", "-qm", "init");
  const bin = join(dir, "bin");
  await mkdir(bin);
  for (const [name, body] of Object.entries({
    agy,
    claude: `touch ${join(dir, "claude-ran")}`,
  })) {
    await writeFile(join(bin, name), `#!/bin/sh\n${body}\n`);
    await chmod(join(bin, name), 0o755);
  }
  process.env.PATH = `${bin}:${process.env.PATH}`;
  process.env.PLUGIN_DATA = join(dir, "data");
  const own = {
    cwd: dir,
    workspacePaths: [dir],
    transcriptPath: join(dir, "t.jsonl"),
  };
  const stop = { ...(await recorded("stop")), ...own };
  const pre = { ...(await recorded("pre-invocation")), ...own };
  const judged = async () =>
    readdir(join(process.env.PLUGIN_DATA!, pre.conversationId, "judged")).catch(
      () => [],
    );
  const finished = async () => {
    for (let i = 0; i < 100 && !(await judged()).length; i++)
      await new Promise((r) => setTimeout(r, 100));
  };
  return { dir, pre, stop, judged, finished };
}

const judging = (output: string) => `sleep 1\n${output}`;

test("a turn's edit is judged by agy off the hook, and the next invocation reports it as chat text", async () => {
  const s = await session(
    judging(`printf '%s\\n' '${FINDING}' '- one' '+ two'`),
  );
  assert.deepEqual(await before(s.pre), []);
  await writeFile(join(s.dir, "a.txt"), "foo\n");
  assert.deepEqual(await after(s.stop), []);
  assert.deepEqual(await s.judged(), []);
  await s.finished();
  const [report] = await before({ ...s.pre, invocationNum: 1 });
  assert.match(
    report!,
    /a\.txt:1 — the word foo appears \(Never write foo\)\n- one\n\+ two/,
  );
  assert.deepEqual(await before({ ...s.pre, invocationNum: 2 }), []);
  await assert.rejects(readFile(join(s.dir, "claude-ran")));
});

test("a finding already shown is not shown again", async () => {
  const s = await session(judging(`printf '%s\\n' '${FINDING}'`));
  await before(s.pre);
  await writeFile(join(s.dir, "a.txt"), "foo\n");
  await after(s.stop);
  await s.finished();
  assert.equal((await before({ ...s.pre, invocationNum: 1 })).length, 1);
  await before(s.pre);
  await writeFile(join(s.dir, "a.txt"), "foo foo\n");
  await after(s.stop);
  await s.finished();
  assert.deepEqual(await before({ ...s.pre, invocationNum: 1 }), []);
});

test("a judge that did not run is reported, and its files wait for the next judge", async () => {
  const s = await session(judging("echo quota >&2\nexit 1"));
  await before(s.pre);
  await writeFile(join(s.dir, "a.txt"), "foo\n");
  await after(s.stop);
  await s.finished();
  const [report] = await before({ ...s.pre, invocationNum: 1 });
  assert.match(
    report!,
    /^The slop judge did not run: judge\.sh exited 1: quota/,
  );
  const state = JSON.parse(
    await readFile(
      join(process.env.PLUGIN_DATA!, s.pre.conversationId, "slop.json"),
      "utf8",
    ),
  );
  assert.equal(state.unjudged.length, 1);
});

test("a turn that touched no file starts no judge", async () => {
  const s = await session(judging("exit 1"));
  await before(s.pre);
  await after(s.stop);
  await new Promise((r) => setTimeout(r, 1500));
  assert.deepEqual(await s.judged(), []);
});
