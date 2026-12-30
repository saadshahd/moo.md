import { describe, expect, test } from "claude-code/testing";
import { filesIn, lastReply, register } from "./planner.ts";

const ON = { planner: true, planner_model: "some-model", planner_timeout: 7 };

/** The planner's hook with its matcher, over a fake `$` whose model answers with each of `replies`. */
function planner(options: object, replies: object[] = []) {
  const hooks: any[][] = [];
  register(
    ((_: string, ...rest: any[]) => {
      hooks.push(rest);
      return { catch: () => {} };
    }) as any,
    options as any,
  );
  const requests: any[] = [];
  const toasts: string[] = [];
  let ask: unknown;
  const $ = {
    session: {
      messages: async () => [],
      usage: async () => ({
        context: {
          breakdown: { memoryFiles: [{ path: "/u/CLAUDE.md", type: "User" }] },
        },
      }),
    },
    fs: { read: async (path: string) => `text of ${path}` },
    command: {
      list: async () => [
        { name: "hope:shape", source: "plugin", description: "Decide." },
        { name: "clear", source: "builtin", description: "Clear." },
      ],
    },
    state: {
      get: async () => ({ value: ask, version: 0 }),
      set: async (_: unknown, value: unknown) => {
        ask = value;
        return { isSet: true, version: 1 };
      },
    },
    model: {
      complete: async (request: any) => {
        requests.push(request);
        return replies[requests.length - 1];
      },
    },
    ui: { toast: (text: string) => toasts.push(text) },
  };
  const submit = (
    text: string,
    origin: { kind: string } = { kind: "composer" },
    env: Record<string, string | undefined> = {},
  ) =>
    hooks[0]![1](
      {
        ...$,
        env: { get: async (name: string) => env[name] },
      },
      { text, origin, context: ["mine"] },
      async (e: unknown) => e,
    );
  return { hooks, requests, toasts, submit };
}

describe("planner", () => {
  test("registers nothing until it is turned on", () => {
    expect(planner({ planner: false }).hooks).toEqual([]);
  });

  test("hears only what the user sent, so another agent's notice costs no call", () => {
    expect(planner(ON).hooks.map(([matcher]) => matcher)).toEqual([
      { origin: [{ kind: "composer" }, { kind: "bridge" }, { kind: "sdk" }] },
    ]);
  });

  test("skips sdk origin and sdk-* entrypoints unless MOO_HOOKS_IN_SDK=1", async () => {
    const { submit, requests } = planner(ON, [
      { isAnswered: true, text: "Changed: new ask" },
    ]);
    expect((await submit("fix it", { kind: "sdk" })).context).toEqual(["mine"]);
    expect(
      (
        await submit("fix it", { kind: "composer" }, {
          CLAUDE_CODE_ENTRYPOINT: "sdk-ts",
        })
      ).context,
    ).toEqual(["mine"]);
    expect(requests.length).toBe(0);

    const optedIn = await submit("fix it", { kind: "sdk" }, {
      CLAUDE_CODE_ENTRYPOINT: "sdk-ts",
      MOO_HOOKS_IN_SDK: "1",
    });
    expect(optedIn.context.length).toBe(2);
    expect(requests.length).toBe(1);
  });

  test("adds the advice after the context other hooks attached, from the model and time the user set", async () => {
    const { submit, requests } = planner(ON, [
      { isAnswered: true, text: "Changed: new ask" },
    ]);
    const { context } = await submit("fix it");
    expect(context.length).toBe(2);
    expect(context[0]).toBe("mine");
    expect(context[1]).toEndWith("Changed: new ask");
    expect(requests[0].model).toBe("some-model");
    expect(requests[0].timeoutMs).toBe(7000);
    expect(requests[0].system).toContain("text of /u/CLAUDE.md");
    expect(requests[0].system).toContain("- hope:shape: Decide.");
    expect(requests[0].system).not.toContain("clear");
  });

  test("a message enters unchanged when no reply comes in time, and the failure shows once", async () => {
    const late = { isAnswered: false, reason: "aborted" };
    const { submit, toasts } = planner(ON, [late, late]);
    expect((await submit("fix it")).context).toEqual(["mine"]);
    expect((await submit("also test it")).context).toEqual(["mine"]);
    expect(toasts).toEqual(["hope planner: no reply within 7 s"]);
  });
});

const said = (role: string, text: string, toolUses: any[] = []) => ({
  role,
  text,
  toolUses,
});

test("the last reply is the agent's last text after the ask's newest message", () => {
  const messages = [
    said("user", "fix it"),
    said("assistant", "looking"),
    said("assistant", "fixed"),
    said("assistant", ""),
  ];
  expect(lastReply(messages, { turns: [{ text: "fix it" }] })).toBe("fixed");
  expect(lastReply(messages, { turns: [{ text: "other" }] })).toBe(undefined);
});

test("the agent's files are those it wrote, with a later edit after the text before it", () => {
  const use = (tool: string, input: object, isError?: true) => ({
    tool,
    input: { file_path: "/r/a.md", ...input },
    isError,
  });
  expect(
    filesIn([
      said("assistant", "", [
        use("Write", { content: "one" }),
        use("Edit", { new_string: "two" }),
        use("Edit", { new_string: "refused" }, true),
        use("Read", {}),
      ]),
    ]),
  ).toEqual([{ name: "a.md", text: "one\n[then changed to]\ntwo" }]);
});
