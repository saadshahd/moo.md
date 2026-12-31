import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmod, mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { RULE } from "../core/reach.ts";
import { JUDGING } from "../core/judge.ts";

const RUN = fileURLToPath(new URL("./run.sh", import.meta.url));
/** A hook still running after this long is killed, so its exit code is null. */
const HOOK_TIMEOUT_MS = 30_000;

/** Runs the hook on `input`; a null input leaves its stdin open. */
function runHook(input: object | null, env: Record<string, string>) {
  return new Promise<{ code: number | null; out: string }>((done, reject) => {
    const child = spawn("/bin/sh", [RUN], {
      env: { ...process.env, ...env },
      timeout: HOOK_TIMEOUT_MS,
    });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", (code) => done({ code, out }));
    child.stdin.on("error", reject);
    if (input !== null) child.stdin.end(JSON.stringify(input));
  });
}

const hook = async (input: object, env: Record<string, string> = {}) =>
  (await runHook(input, env)).out;

async function turn(transcript: string[] = []) {
  const dir = await mkdtemp(join(tmpdir(), "hope-"));
  const recorded = JSON.parse(
    await readFile(
      new URL("./fixtures/pre-invocation.json", import.meta.url),
      "utf8",
    ),
  );
  const transcriptPath = join(dir, "t.jsonl");
  await writeFile(
    transcriptPath,
    transcript.map((content) => JSON.stringify({ content })).join("\n"),
  );
  return {
    input: { ...recorded, cwd: dir, workspacePaths: [dir], transcriptPath },
    env: {
      PLUGIN_DATA: join(dir, "data"),
      CLAUDE_CONFIG_DIR: join(dir, "claude"),
    },
  };
}

const texts = (out: string): string[] =>
  (JSON.parse(out).injectSteps ?? []).map(
    (s: any) => s.systemMessage.systemMessage,
  );

test("reach's rule and memory guidance are injected on a conversation that lacks them", async () => {
  const { input, env } = await turn();
  const said = texts(await hook(input, env));
  assert.equal(said.length, 2);
  assert.equal(said[0], RULE);
  assert.match(said[1]!, /^# Auto memory \(/);
});

test("reach and memory are not injected again once the transcript holds them", async () => {
  const { input, env } = await turn();
  const initial = texts(await hook(input, env));
  await writeFile(
    input.transcriptPath,
    initial
      .map((t) =>
        JSON.stringify({
          content: `<SYSTEM_MESSAGE>\n${t}\n</SYSTEM_MESSAGE>`,
        }),
      )
      .join("\n"),
  );
  assert.equal(await hook(input, env), "{}");
});

test("a judge's own session is inert", async () => {
  const { input, env } = await turn();
  assert.equal(await hook(input, { ...env, [JUDGING]: "1" }), "{}");
});

test("without node the hook says so once and fails open", async () => {
  const { input, env } = await turn();
  const bin = await mkdtemp(join(tmpdir(), "hope-bin-"));
  for (const tool of [
    "/bin/cat",
    "/usr/bin/sed",
    "/usr/bin/grep",
    "/usr/bin/dirname",
  ])
    await symlink(tool, join(bin, basename(tool)));
  const said = texts(await hook(input, { ...env, PATH: bin }));
  assert.deepEqual(said, ["hope hooks are off: node is not on PATH"]);
  await writeFile(input.transcriptPath, JSON.stringify({ content: said[0] }));
  assert.equal(await hook(input, { ...env, PATH: bin }), "{}");
});

test("a node too old to run TypeScript is reported once with its version", async () => {
  const { input, env } = await turn();
  const bin = await mkdtemp(join(tmpdir(), "hope-bin-"));
  await writeFile(join(bin, "node"), "#!/bin/sh\necho '22.5.0 false'\n");
  await chmod(join(bin, "node"), 0o755);
  const path = `${bin}:${process.env.PATH}`;
  const said = texts(await hook(input, { ...env, PATH: path }));
  assert.match(
    said[0]!,
    /^hope hooks are off: node 22\.5\.0 cannot run TypeScript/,
  );
  await writeFile(input.transcriptPath, JSON.stringify({ content: said[0] }));
  assert.equal(await hook(input, { ...env, PATH: path }), "{}");
});

test("a stdin that never ends gets {} once the watchdog fires", async () => {
  const { env } = await turn();
  const res = await runHook(null, env);
  assert.equal(res.code, 0);
  assert.equal(res.out, "{}");
});
