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
import { endTurn, judgedTexts, startTurn } from "./judged.ts";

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
  const state = join(dir, "data", "c1");
  const judged = async () =>
    (await readdir(join(state, "judged")).catch(() => [])).filter((n) =>
      n.endsWith(".json"),
    );
  const finished = async () => {
    for (let i = 0; i < 100 && !(await judged()).length; i++)
      await new Promise((r) => setTimeout(r, 100));
  };
  const turn = async (edit?: string) => {
    await startTurn(state, dir);
    if (edit) await writeFile(join(dir, "a.txt"), edit);
    await endTurn(state, dir, "agy");
  };
  return { dir, state, judged, finished, turn };
}

const judging = (output: string) => `sleep 1\n${output}`;

test("a turn's edit is judged by the named runtime off the hook, and the next turn reports it as chat text", async () => {
  const s = await session(
    judging(`printf '%s\\n' '${FINDING}' '- one' '+ two'`),
  );
  assert.deepEqual(await judgedTexts(s.state), []);
  await s.turn("foo\n");
  assert.deepEqual(await s.judged(), []);
  await s.finished();
  const [report] = await judgedTexts(s.state);
  assert.match(
    report!,
    /a\.txt:1 — the word foo appears \(Never write foo\)\n- one\n\+ two/,
  );
  assert.deepEqual(await judgedTexts(s.state), []);
  await assert.rejects(readFile(join(s.dir, "claude-ran")));
});

test("a finding already shown is not shown again", async () => {
  const s = await session(judging(`printf '%s\\n' '${FINDING}'`));
  await s.turn("foo\n");
  await s.finished();
  assert.equal((await judgedTexts(s.state)).length, 1);
  await s.turn("foo foo\n");
  await s.finished();
  assert.deepEqual(await judgedTexts(s.state), []);
});

test("a judge that did not run is reported, and its files wait for the next judge", async () => {
  const s = await session(judging("echo quota >&2\nexit 1"));
  await s.turn("foo\n");
  await s.finished();
  const [report] = await judgedTexts(s.state);
  assert.match(
    report!,
    /^The slop judge did not run: judge\.sh exited 1: quota/,
  );
  const state = JSON.parse(await readFile(join(s.state, "slop.json"), "utf8"));
  assert.equal(state.unjudged.length, 1);
});

test("a prompt before the open turn ended keeps that turn's start, so its edits are judged", async () => {
  const s = await session(judging(`printf '%s\\n' '${FINDING}'`));
  await startTurn(s.state, s.dir);
  await writeFile(join(s.dir, "a.txt"), "foo\n");
  await startTurn(s.state, s.dir);
  await endTurn(s.state, s.dir, "agy");
  await s.finished();
  assert.equal((await judgedTexts(s.state)).length, 1);
});

test("a turn that touched no file starts no judge", async () => {
  const s = await session(judging("exit 1"));
  await s.turn();
  await new Promise((r) => setTimeout(r, 1500));
  assert.deepEqual(await s.judged(), []);
});
