import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmod, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { JUDGING } from "../core/judge.ts";
import { RULE } from "../core/reach.ts";

const RUN = fileURLToPath(new URL("./run.sh", import.meta.url));

function hook(input: object, env: Record<string, string> = {}) {
  return new Promise<string>((done) => {
    const child = spawn("/bin/sh", [RUN], { env: { ...process.env, ...env } });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.on("close", () => done(out));
    child.stdin.end(JSON.stringify(input));
  });
}

async function session() {
  const dir = await mkdtemp(join(tmpdir(), "hope-codex-"));
  const input = (hook_event_name: string) => ({
    session_id: "s1",
    cwd: dir,
    hook_event_name,
    source: "startup",
  });
  const env = {
    PLUGIN_DATA: join(dir, "data"),
    CLAUDE_CONFIG_DIR: join(dir, "claude"),
  };
  return { input, env };
}

const context = (out: string) =>
  JSON.parse(out).hookSpecificOutput?.additionalContext ?? "";

test("a session start brings reach's rule and the shared memory guidance", async () => {
  const { input, env } = await session();
  const said = context(await hook(input("SessionStart"), env));
  assert.ok(said.startsWith(RULE));
  assert.match(said, /# Auto memory \(/);
  assert.match(said, /apply_patch/);
});

test("a judge's own session is inert", async () => {
  const { input, env } = await session();
  assert.equal(
    await hook(input("SessionStart"), { ...env, [JUDGING]: "1" }),
    "{}",
  );
});

test("a hook that cannot keep its state passes the event on and says why", async () => {
  const { input, env } = await session();
  const blocked = join(await mkdtemp(join(tmpdir(), "hope-codex-")), "file");
  await writeFile(blocked, "");
  const out = JSON.parse(
    await hook(input("UserPromptSubmit"), { ...env, PLUGIN_DATA: blocked }),
  );
  assert.match(out.systemMessage, /^hope hooks failed, so it is off/);
});

test("without node the hook tells the user at session start and passes every other event", async () => {
  const { input, env } = await session();
  const bin = await mkdtemp(join(tmpdir(), "hope-bin-"));
  for (const tool of ["/bin/cat", "/usr/bin/dirname"])
    await symlink(tool, join(bin, basename(tool)));
  assert.deepEqual(
    JSON.parse(await hook(input("SessionStart"), { ...env, PATH: bin })),
    { systemMessage: "hope hooks are off: node is not on PATH" },
  );
  assert.equal(await hook(input("Stop"), { ...env, PATH: bin }), "{}");
});

test("a node too old to run TypeScript is named with its version", async () => {
  const { input, env } = await session();
  const bin = await mkdtemp(join(tmpdir(), "hope-bin-"));
  await writeFile(join(bin, "node"), "#!/bin/sh\necho '22.5.0 false'\n");
  await chmod(join(bin, "node"), 0o755);
  const out = await hook(input("SessionStart"), {
    ...env,
    PATH: `${bin}:${process.env.PATH}`,
  });
  assert.match(
    JSON.parse(out).systemMessage,
    /^hope hooks are off: node 22\.5\.0 cannot run TypeScript/,
  );
});
