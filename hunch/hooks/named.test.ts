import { describe, expect, mock, test } from "claude-code/testing";
import { heldSkills, missLine, namedSkills, runLine } from "./named.tsx";
import { ASKS_RULE, CARD_FORMAT } from "./tend.tsx";

const SKILLS = ["hope:compose", "hope:intent", "hope:freeze", "hope:consult", "hope:widen", "hope:deepen", "hope:reduce", "hope:judge", "hope:shift", "hope:inversion", "hope:draft", "sound:review", "term-radar", "mattpocock-skills:domain-modeling"];
// A skill's row as Claude Code sends it to the model: its folder names the skill.
const row = (dir: string) => `Base directory for this skill: ${dir}\n\nThe skill's body.`;

// The user's typed prompts, cut to the commands they write.
describe("the skills a prompt names", () => {
  test("are its commands past the first, which Claude Code runs itself", () => {
    expect(namedSkills("/compose /intent the drag feels rigid … /freeze the current pain /consult  /widen /deepen\nultrathink", SKILLS)).toEqual(["hope:intent", "hope:freeze", "hope:consult", "hope:widen", "hope:deepen"]);
    expect(namedSkills("you /judge and coose the best", SKILLS)).toEqual(["hope:judge"]);
    expect(namedSkills("never fluff, highly /reduce d", SKILLS)).toEqual(["hope:reduce"]);
    expect(namedSkills("/hope:compose find more names /term-radar and /mattpocock-skills:domain-modeling and /hope:shift and /hope:inversion", SKILLS)).toEqual(["term-radar", "mattpocock-skills:domain-modeling", "hope:shift", "hope:inversion"]);
    expect(namedSkills("/hope:intent why is my disk full?", SKILLS)).toEqual([]);
  });
  test("are never a bare word, a path, a URL or a command no skill answers", () => {
    expect(namedSkills("draft designs in openpencil then I can decide", SKILLS)).toEqual([]);
    expect(namedSkills("review the open pr and fix findings", SKILLS)).toEqual([]);
    expect(namedSkills("read /Users/me/notes.md, https://declarative-dragging.github.io/ and solo://proj/25/process/qa-sweep--915", SKILLS)).toEqual([]);
    expect(namedSkills("what does /context show?", SKILLS)).toEqual([]);
  });
});

// From a live session: the command a prompt starts with, then a skill the Skill tool loaded.
test("a skill is held once its row is in what the model reads, never where a reply or a tool's output quotes it", () => {
  const api = [
    {
      role: "user",
      content: [
        { type: "text", text: "<command-message>hope:explain</command-message>\n<command-name>/hope:explain</command-name>\n<command-args>what 2+2 equals. Also /hope:judge it.</command-args>" },
        { type: "text", text: row("/Users/me/repos/moo.md-release/hope/skills/explain") },
      ],
    },
    { role: "assistant", content: [{ type: "text", text: row("/Users/me/repos/moo.md-release/hope/skills/widen") }, { type: "tool_use", id: "t", name: "Skill", input: { skill: "hope:judge" } }] },
    {
      role: "user",
      content: [
        { type: "tool_result", tool_use_id: "t", content: row("/Users/me/repos/moo.md-release/hope/skills/shape") },
        { type: "text", text: row("/Users/me/repos/moo.md-release/hope/skills/judge") },
        { type: "text", text: `Skills this session ran:\n\n${row("/plugins/cache/moo-md/hope/14.0.0/skills/deepen")}\n\n${row("/plugins/cache/moo-md/hope/14.0.0/skills/consult")}` },
      ],
    },
  ];
  expect(heldSkills(api, ["hope:explain", "hope:judge", "hope:widen", "hope:shape", "hope:deepen", "hope:consult"])).toEqual(["hope:explain", "hope:judge", "hope:deepen", "hope:consult"]);
});

test("a prompt has each skill it names that Claude does not hold named to Claude beside tend's ask; one still not run is named on the next prompt; a peer's prompt, a stopped turn and a compaction add nothing", async ($, on) => {
  mock.store(on);
  mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.cwd", () => ({ value: "/p" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("command.list", () => ({ value: [{ name: "hope:compose" }] as any }));
  const listing = ["hope:compose", "hope:widen", "hope:deepen", "hope:consult"].map((name) => ({ name, source: "plugin", pluginName: "hope", tokens: 1 }));
  on("session.usage", () => ({ value: { startedAt: 0, context: { window: 200_000, breakdown: { memoryFiles: [], skills: { totalSkills: 4, includedSkills: 4, tokens: 4, skillFrontmatter: listing } } }, rateLimits: [] } }) as any);
  const loads = (skill: string) => ({ role: "user", content: [{ type: "text", text: row(`/Users/me/repos/moo.md/hope/skills/${skill}`) }] });
  let api = [loads("deepen")];
  on("session.messages", (_: any, e: any) => ({ value: e?.as === "api" ? api : [] }) as any);
  on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  const summary = { role: "user", content: [{ type: "text", text: "Summary." }] };
  on("session.compact", () => {
    api = [summary];
    return { messages: [{ role: "user" as const, text: "Summary.", toolUses: [] }] };
  });
  // tend's asks rule rides whichever prompt finds the conversation without it; this test is about named skills.
  const enter = async (text: string, kind = "composer") =>
    (((await $.prompt.submit({ text, origin: { kind } } as any)) as any).context ?? []).filter((c: string) => c !== ASKS_RULE);
  const turn = (reason = "answer") => $.turn.complete({ answer: "Done.", durationMs: 1, isAborted: reason === "aborted", turnId: "t", reason } as any);

  expect(await enter("/hope:compose fix the rail, then /widen and /deepen")).toEqual([runLine(["hope:widen"]), CARD_FORMAT]);
  await turn();
  expect(await enter("/widen it", "peer")).toEqual([]);
  expect(await enter("go on")).toEqual([missLine(["hope:widen"])]);
  await turn();
  expect(await enter("thanks")).toEqual([]);

  expect(await enter("now /consult")).toEqual([runLine(["hope:consult"])]);
  api = [...api, loads("consult")];
  await turn();
  expect(await enter("next")).toEqual([]);

  expect(await enter("and /widen")).toEqual([runLine(["hope:widen"])]);
  await turn("aborted");
  expect(await enter("never mind")).toEqual([]);

  expect(await enter("then /widen")).toEqual([runLine(["hope:widen"])]);
  api = [...api, loads("widen")];
  await $.session.compact({ trigger: "auto", messages: [] } as any);
  await turn();
  expect(await enter("after the compaction")).toEqual([]);
});
