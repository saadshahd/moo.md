import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { test } from "node:test";
import moo from "./index.ts";

const CHILD = "child";
const hooks = await moo.server({
  client: {
    session: {
      get: async ({ path }: { path: { id: string } }) => ({
        data: { parentID: path.id === CHILD ? "main" : undefined },
      }),
    },
  },
} as never);

test("opencode 1 keeps the user's skill folders and gains moo's", async () => {
  const config = { skills: { paths: ["/mine"] } };
  await hooks.config!(config as never);
  const [mine, ...added] = config.skills.paths;
  assert.equal(mine, "/mine");
  assert.notEqual(added.length, 0);
  await Promise.all(added.map((path) => access(path)));
});

test("opencode 1 denies the reader every tool before it allows any", async () => {
  const config: { agent?: Record<string, { permission: object }> } = {};
  await hooks.config!(config as never);
  assert.deepEqual(Object.entries(config.agent!["fresh-reader"]!.permission), [
    ["*", "deny"],
    ["read", "allow"],
    ["grep", "allow"],
    ["glob", "allow"],
  ]);
});

test("opencode 1 puts the Plain style in main sessions only", async () => {
  const added = async (sessionID?: string) => {
    const system: string[] = [];
    await hooks["experimental.chat.system.transform"]!(
      { sessionID } as never,
      { system },
    );
    return system.length;
  };
  assert.deepEqual(
    [await added("main"), await added(CHILD), await added()],
    [1, 0, 0],
  );
});
