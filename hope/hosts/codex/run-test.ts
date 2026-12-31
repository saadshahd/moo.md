import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmod, mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { JUDGING } from "../core/judge.ts";
import { RULE } from "../core/reach.ts";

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

/** A `codex` first on PATH that logs its stdin and guard, then runs `does`. */
async function planning(does: string) {
  const { input, env } = await session();
  const bin = await mkdtemp(join(tmpdir(), "hope-bin-"));
  const log = join(bin, "log");
  await writeFile(
    join(bin, "codex"),
    `#!/bin/sh\necho "guard=$${JUDGING}" >> ${log}\ncat >> ${log}\n${does}\n`,
  );
  await chmod(join(bin, "codex"), 0o755);
  const says = async (event: string, more: object, settings = {}) =>
    JSON.parse(
      await hook(
        { ...input(event), ...more },
        {
          ...env,
          PATH: `${bin}:${process.env.PATH}`,
          CODEX_HOME: bin,
          HOPE_PLANNER: "1",
          ...settings,
        },
      ),
    );
  return { says, asked: () => readFile(log, "utf8").catch(() => "") };
}

test("the planner advises on a prompt, from a run whose own hope hooks are inert", async () => {
  const { says, asked } = await planning("echo 'Changed: new ask'");
  const out = await says("UserPromptSubmit", { prompt: "fix it" });
  assert.match(out.hookSpecificOutput.additionalContext, /Changed: new ask$/m);
  assert.match(await asked(), /^guard=1\n/);
});

test("the planner reads what the agent last said", async () => {
  const { says, asked } = await planning("echo NONE");
  await says("UserPromptSubmit", { prompt: "fix it" });
  await says("Stop", { last_assistant_message: "fixed the parser" });
  await says("UserPromptSubmit", { prompt: "also test it" });
  assert.match(await asked(), /\[Agent, last reply\]\nfixed the parser/);
});

test("the planner makes no call while it is off, or for a subagent's or another agent's text", async () => {
  const { says, asked } = await planning("echo 'Changed: new ask'");
  const notice = "<agent_message>part one is in</agent_message>";
  await says("UserPromptSubmit", { prompt: "fix it" }, { HOPE_PLANNER: "" });
  await says("UserPromptSubmit", { prompt: "fix it", agent_id: "a1" });
  await says("UserPromptSubmit", { prompt: notice });
  assert.equal(await asked(), "");
});

test("without a sign-in the prompt goes through and the user is told why, once", async () => {
  const { says } = await planning("echo 'Error: Not logged in.' >&2; exit 1");
  assert.deepEqual(await says("UserPromptSubmit", { prompt: "fix it" }), {
    systemMessage:
      "hope planner failed, so it is off for this event: codex exited 1: Error: Not logged in.",
  });
  assert.deepEqual(await says("UserPromptSubmit", { prompt: "test it" }), {});
});

test("a planner that outlasts its time is stopped and the prompt goes through", async () => {
  const { says } = await planning("exec sleep 20");
  const out = await says(
    "UserPromptSubmit",
    { prompt: "fix it" },
    { HOPE_PLANNER_TIMEOUT: "1" },
  );
  assert.match(out.systemMessage, /no reply within 1 s$/);
});

test("CLAUDE_CODE_ENTRYPOINT=sdk-* skips planner unless MOO_HOOKS_IN_SDK=1", async () => {
  const { says, asked } = await planning("echo 'Changed: new ask'");
  await says(
    "UserPromptSubmit",
    { prompt: "fix it" },
    { CLAUDE_CODE_ENTRYPOINT: "sdk-ts" },
  );
  assert.equal(await asked(), "");
  const out = await says(
    "UserPromptSubmit",
    { prompt: "fix it" },
    { CLAUDE_CODE_ENTRYPOINT: "sdk-ts", MOO_HOOKS_IN_SDK: "1" },
  );
  assert.match(out.hookSpecificOutput.additionalContext, /Changed: new ask$/m);
});

test("a stdin that never ends gets {} once the watchdog fires", async () => {
  const { env } = await session();
  const res = await runHook(null, env);
  assert.equal(res.code, 0);
  assert.equal(res.out, "{}");
});
