import type { RenderSurface } from "claude-code";
import { describe, expect, mock, test } from "claude-code/testing";
import { CARD_FORMAT, owedLine, owedSteps, prose, textKey, wantsShort, SHORT_CAP, IDEAS_FORMAT, ideaSegments, bandModel, cardRows, chipLabel, factParts, bareFact, cleanCard, keepProject, PROJECTS_KEY, ASKS_KEY, ASKS_RULE, carriedLine, commandFor, loadedCommand, slashName, latestCard, proseQuestions, replayCard, replayRows, stripCards, swapAnswer, turnQuestions, answeredContext, withOpen, coverItems, MUST_KEEP, lostTokens, MAX_PASSES, nextStep, wordForWord, type Pass } from "./tend.tsx";
import { askLines, splitAsks, type Ask } from "../hosts/core/tend.ts";

const NO_MEMORY = { value: { startedAt: 0, context: { window: 200_000 }, rateLimits: [] } };
const block = (json: string) => `reply\n\`\`\`card\n${json}\n\`\`\`\n`;
const said = (text: string) => ({ role: "assistant" as const, text, toolUses: [] });

describe("card parse", () => {
  test("good block", async () => {
    expect(latestCard([said(block('{"facts":["a"],"questions":[{"q":"x?","options":[]}]}'))])).toEqual({
      facts: ["a"],
      questions: [{ q: "x?", options: [] }],
    });
  });
  test("bad JSON is skipped for an older good one", async () => {
    expect(
      latestCard([said(block('{"facts":["old"]}')), said(block("{not json"))]),
    ).toEqual({ facts: ["old"] });
  });
  test("absent keys stay absent; no block is empty", async () => {
    expect(latestCard([said(block('{"facts":["s"]}'))])).toEqual({ facts: ["s"] });
    expect(latestCard([said("no card")])).toEqual({});
  });
  test("each key from the newest block that has it", async () => {
    expect(
      latestCard([
        said(block('{"ideas":[{"by":"Tufte","idea":"v"}],"facts":["a"]}')),
        said(block('{"facts":["b"]}')),
      ]),
    ).toEqual({ facts: ["b"], ideas: [{ by: "Tufte", idea: "v" }] });
  });
  test("[] clears an older list", async () => {
    expect(
      latestCard([said(block('{"facts":["a"]}')), said(block('{"facts":[]}'))]),
    ).toEqual({ facts: [] });
  });
  test("suggestions add up across blocks, oldest first", async () => {
    expect(
      latestCard([
        said(block('{"suggestions":["a"]}')),
        said(block('{"facts":["x"]}')),
        said(block('{"suggestions":["b","c"]}')),
      ]),
    ).toEqual({ facts: ["x"], suggestions: ["a", "b", "c"] });
  });
  test("a repeated suggestion shows once", async () => {
    expect(
      latestCard([
        said(block('{"suggestions":["a","b"]}')),
        said(block('{"suggestions":["a","b","c"]}')),
      ]),
    ).toEqual({ suggestions: ["a", "b", "c"] });
  });
  test("latest block wins", async () => {
    expect(
      latestCard([
        said(block('{"facts":["a"]}')),
        said(block('{"facts":["b"]}')),
      ]),
    ).toEqual({ facts: ["b"] });
  });
});

test("a card quoted in a reply is shown, and so is everything after it", async () => {
  const reply = 'It said:\n> ```card\n> {"facts":["x"]}\n> ```\n\nPart of this is stale.';
  expect(stripCards(reply)).toBe(reply);
  expect(latestCard([said(reply)])).toEqual({});
});

test("card block hidden, closed or still streaming", async () => {
  expect(stripCards(block('{"facts":["x"]}'))).toBe("reply");
  expect(stripCards('reply\n```card\n{"facts":["x"],"qu')).toBe("reply");
});

test("malformed fields dropped, good ones kept", async () => {
  expect(
    cleanCard({
      intent: "x",
      facts: ["a", 2, ""],
      questions: [{ q: "a?", options: "y" }, { q: "b?", options: ["y"] }],
      suggestions: [3],
    }),
  ).toEqual({
    facts: ["a"],
    questions: [{ q: "b?", options: ["y"] }],
    suggestions: [],
  });
});

test("a draft is a string; \"\" clears an older one; a card without it parses as before", async () => {
  expect(cleanCard({ draft: " /d/a.md " })).toEqual({ draft: "/d/a.md" });
  expect(cleanCard({ draft: 3, facts: ["a"] })).toEqual({ facts: ["a"] });
  expect(latestCard([said(block('{"draft":"/d/a.md"}')), said(block('{"draft":""}'))])).toEqual({ draft: "" });
  expect(latestCard([said(block('{"draft":"/d/a.md"}')), said(block('{"facts":["b"]}'))])).toEqual({ draft: "/d/a.md", facts: ["b"] });
});

test("a chip previews its card with one number", async () => {
  const c = { questions: [{ q: "x", options: [] }, { q: "y", options: [] }], suggestions: ["a"] };
  expect(chipLabel("questions", c)).toBe("questions 2");
  expect(chipLabel("suggestions", c)).toBe("suggestions 1");
});
test("a fact is a list item", async () => {
  const rows = cardRows({ facts: ["alpha beta gamma delta"] } as any, "facts");
  expect(rows[0]?.[0]?.label).toBe("• alpha beta gamma delta");
});
test("a fact reads as its claim, then the rest dim under it, a blank line between facts", async () => {
  expect(factParts("Suno sings. ACE Studio lost because it has no Arabic.")).toEqual(["Suno sings.", "ACE Studio lost because it has no Arabic."]);
  const rows = cardRows({ facts: ["Suno sings. ACE lost.", "One claim"] } as any, "facts");
  expect(rows.map((r) => r.map((i) => [i.label, i.kind, i.indent ?? 0]))).toEqual([
    [["• Suno sings.", "line", 0]],
    [["ACE lost.", "note", 2]],
    [],
    [["• One claim", "line", 0]],
  ]);
});
test("a skill name resolves to a real command, or none where it could mean several", async () => {
  const names = ["hope:clarify", "hope:judge", "clear", "sound:review", "other:review"];
  expect(commandFor(names, "clarify")).toBe("hope:clarify");
  expect(commandFor(names, "hope:judge")).toBe("hope:judge");
  expect(commandFor(names, "nope")).toBeUndefined();
  expect(commandFor(names, "review")).toBeUndefined();
});

test("a prompt runs a command only when it starts with one", async () => {
  expect(slashName("/hope:intent add retries")).toBe("hope:intent");
  expect(slashName("/intent")).toBe("intent");
  expect(slashName("/hope:intent.md is here")).toBeUndefined();
  expect(slashName("/Users/me/notes.md")).toBeUndefined();
  expect(slashName("run /hope:intent")).toBeUndefined();
});

test("a loaded skill's folder names its command, the plugin's own over a namesake", async () => {
  const names = ["intent", "other:intent", "hope:intent", "hope:shape", "mattpocock-skills:research"];
  expect(loadedCommand(names, row("/Users/me/.claude/plugins/cache/moo-md/hope/13.11.0/skills/intent"))).toBe("hope:intent");
  expect(loadedCommand(names, row("/Users/me/repos/moo.md/hope/skills/shape"))).toBe("hope:shape");
  expect(loadedCommand(names, row("/Users/me/.claude/plugins/cache/mattpocock/mattpocock-skills/1.2.0/skills/engineering/research"))).toBe("mattpocock-skills:research");
  expect(loadedCommand(names, row("/Users/me/.claude/skills/intent"))).toBe("intent");
  expect(loadedCommand(names, row("/Users/me/repos/moo.md/hope/agents/intent"))).toBeUndefined();
  expect(loadedCommand(names, "A note a tool handed over.")).toBeUndefined();
});

test("fact source prefix stripped", async () => {
  expect(bareFact("User confirmed: dark mode exists")).toBe("dark mode exists");
  expect(bareFact("Found: no settings page")).toBe("no settings page");
  expect(bareFact("Toggle only")).toBe("Toggle only");
});

const model = (card: object, open: string | null = null) => bandModel(card as any, open ? { item: `card:${open}` } : null);

describe("band", () => {
  test("no card: nothing", async () => {
    expect(model({})).toEqual({ chips: [], body: [] });
  });
  test("only questions and suggestions are chips, and only with content", async () => {
    const b = model({ facts: ["a"], ideas: [{ by: "x", idea: "y" }], suggestions: [], questions: [{ q: "a?", options: ["y"] }] });
    expect(b.chips.map((c) => c.id)).toEqual(["chip:questions"]);
  });
  test("an unfolded card marks its chip and draws under the chips, a blank line apart", async () => {
    const card = { suggestions: ["a", "b"] };
    const b = model(card, "suggestions");
    expect(b.chips[0]?.open).toBe(true);
    expect(b.body).toEqual([[], ...cardRows(card, "suggestions")]);
  });
test("a question's rows: the question, which takes no click, then each answer", async () => {
    const rows = cardRows(
      { questions: [{ q: "a?", options: ["x", "y"] }] },
      "questions",
    );
    expect(rows.map((r) => r.map((i) => i.id))).toEqual([["question:0"], ["answer:0:0"], ["answer:0:1"]]);
    expect(rows.flat().map((i) => i.kind)).toEqual(["title", "line", "line"]);
  });
});

describe("open questions", () => {
  test("a line ending in ? is a question; code, the card and list markers are not", async () => {
    const reply = "Done.\n- Ship it now?\n```ts\nconst a = b?\n```\nIs that right?\n" + block('{"intent":"x?"}');
    expect(proseQuestions(reply, [])).toEqual(["Ship it now?", "Is that right?"]);
  });
  test("a quoted card hides nothing after it", async () => {
    const reply = "It said:\n> ```card\n> {\"facts\":[\"x\"]}\n> ```\n\nShould the demo keep going?";
    expect(proseQuestions(reply, [])).toEqual(["Should the demo keep going?"]);
  });
  test("one already a card question, or asked twice, is skipped", async () => {
    expect(proseQuestions("Ship it?\nShip it?\nWhich one?", ["Which one?"])).toEqual(["Ship it?"]);
  });
  test("a turn leaves open its card's questions when it lists any; else those open before, then its prose ones", async () => {
    const before = [{ q: "Old?", options: ["y"] }];
    // A card that lists questions lists them all: its prose, even a reworded copy, adds none.
    expect(turnQuestions(block('{"questions":[{"q":"New?","options":["a"]}]}') + "**4. New, reworded.** What now?", before)).toEqual([
      { q: "New?", options: ["a"] },
    ]);
    expect(turnQuestions(block('{"questions":[]}') + "Ship?", before)).toEqual([{ q: "Ship?", options: [] }]);
    expect(turnQuestions("Old?\nShip?", before)).toEqual([...before, { q: "Ship?", options: [] }]);
  });
  test("the card shows the open questions, not its blocks' own; none kept yet leaves the blocks'", async () => {
    const card = { facts: ["i"], questions: [{ q: "Stale?", options: [] }] };
    expect(withOpen(card, [])).toEqual({ facts: ["i"] });
    expect(withOpen(card, [{ q: "Now?", options: [] }])).toEqual({ facts: ["i"], questions: [{ q: "Now?", options: [] }] });
    expect(withOpen(card, undefined)).toEqual(card);
  });
  test("a prose question joins the card, a repeat does not, and the next prompt closes them all", async ($, on) => {
    mock.store(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.cwd", () => ({ value: "/p" }));
    const msgs = [said(block('{"facts":["i"],"questions":[{"q":"Which one?","options":["a"]}]}'))];
    on("session.messages", (_: any, e: any) => ({ value: e?.as === "api" ? [] : msgs }) as any);
    on("ui.invalidate", () => ({ value: undefined }));
    on("turn.complete", (_, e) => ({ text: e.answer }));
    on("prompt.submit", (_, e) => ({ text: e.text }));
    on("session.compact", () => ({ messages: [{ role: "user" as const, text: "Summary.", toolUses: [] }] }));
    const turn = (answer: string) =>
      $.turn.complete({ answer, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
    const replayed = async () =>
      latestCard((await $.session.compact({ trigger: "manual", messages: msgs })).messages as any);
    await turn("Which one?\nShip it now?");
    await turn("Ship it now?");
    expect((await replayed()).questions).toEqual([
      { q: "Which one?", options: ["a"] },
      { q: "Ship it now?", options: [] },
    ]);
    await $.prompt.submit({ text: "check it against main", origin: { kind: "composer" } } as any);
    expect(await replayed()).toEqual({ facts: ["i"] });
  });
});

test("a compaction ends on the whole card, word for word, open questions only", async ($, on) => {
  const card = {
    facts: ["The summary keeps what it chooses; the card keeps the rest."],
    suggestions: ["Replay the card → never trust the summary."],
    questions: [{ q: "Closed?", options: ["y"] }],
  };
  const open = [{ q: "Ship now?", options: ["yes", "no"] }, { q: "Which branch?", options: [] }];
  mock.store(on, { "tend:s1:open": open });
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  const summary = { role: "user" as const, text: "Summary: we talked about tend.", toolUses: [] };
  on("session.compact", () => ({ messages: [summary] }));
  const { messages } = await $.session.compact({ trigger: "manual", messages: [said(block(JSON.stringify(card)))] });
  expect(messages?.[0]).toEqual(summary);
  expect(latestCard([messages![1] as any])).toEqual({ ...card, questions: open });
  for (const s of [card.facts[0], card.suggestions[0], ...open.map((q) => q.q)])
    expect(messages?.[1]?.text.includes(JSON.stringify(s))).toBe(true);
});

test("the card a compaction ends on draws as one folded line; a press unfolds it, another folds it; Claude still gets the block", async ($, on) => {
  const card = {
    facts: ["Rows show under the line. The band alone lost."],
    suggestions: ["Measure it"],
    questions: [{ q: "Ship it?", options: ["yes", "later"] }],
    ideas: [{ by: "Ruby", idea: "End on the bridge", why: "it lands" }],
  };
  const text = replayCard(card)!;
  const host: string[] = [];
  on("ui.render", (_: any, e: any) => {
    host.push(e.props.text);
    return { type: "Box", props: {} } as any;
  });
  const reply = await $.ui.mount({
    plugin: "hunch",
    surface: "terminal",
    component: "AssistantMessage",
    props: { text } as any,
  });
  /* A press handle is new on each draw; the rest of the tree is what shows. */
  const drawn = async () => JSON.stringify(await reply.drawn(), (k, v) => (k === "press" ? undefined : v));
  const press = () => reply.press({ key: `replay:${textKey(text)}` });
  const parts = [
    "facts",
    "Rows show under the line.",
    "The band alone lost.",
    "Measure it",
    "Ship it?",
    "yes",
    "later",
    "Ruby",
    "End on the bridge",
    "it lands",
  ];
  const folded = await drawn();
  expect(folded).toContain("▸ card kept past compaction");
  for (const s of parts) expect(folded).not.toContain(s);
  await press();
  const open = await drawn();
  expect(open).toContain("▾ card kept past compaction");
  for (const s of parts) expect(open).toContain(s);
  await press();
  expect(await drawn()).toBe(folded);
  expect(host).toEqual([]);
  expect(latestCard([said(text)])).toEqual(card);
});

test("an empty card adds nothing to a compaction", async () => {
  expect(replayCard({})).toBeUndefined();
});

/** A store that refuses a write taking its JSON past `cap` characters, as the engine's does past 4 MiB;
 * it lists its keys once `listed` resolves. */
function cappedStore(on: any, cap: number, entries: [string, unknown][] = [], listed = Promise.resolve()): Map<string, unknown> {
  const store = new Map<string, unknown>(entries);
  const size = () => JSON.stringify(Object.fromEntries(store)).length;
  on("store.get", (_: any, e: any) => ({ value: store.get(e.key) }));
  on("store.set", (_: any, e: any) => {
    const was = store.get(e.key);
    store.set(e.key, e.value);
    if (size() > cap) {
      was === undefined ? store.delete(e.key) : store.set(e.key, was);
      throw new Error("$.store.set: over the limit");
    }
    return { value: undefined };
  });
  on("store.delete", (_: any, e: any) => (store.delete(e.key), { value: undefined }));
  on("store.keys", async () => (await listed, { value: [...store.keys()] }));
  return store;
}

const MiB = 2 ** 20;
/** A session's shortened replies, as tend saves them: one reply of about `mib` MiB. */
const savedOf = (s: string, mib: number): [string, unknown] => [`tend:${s}:short`, { reply: "x".repeat(mib * MiB - 100) }];

test("a new session keeps the newest sessions that fit in 3 MiB, however many", async ($, on) => {
  const old = Array.from({ length: 5 }, (_, i) => `old${i}`);
  const store = cappedStore(on, 8 * MiB, [...old.map((s) => savedOf(s, 1)), ["tend:recent", old]]);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.start", (_, e) => e);
  await $.session.start({ source: "startup", cwd: "/p" } as any);
  // The prune runs unawaited.
  await clock.settle();
  expect([...store.keys()].filter((k) => k !== "tend:recent")).toEqual(old.slice(0, 3).map((s) => savedOf(s, 1)[0]));
  expect(store.get("tend:recent")).toEqual(["s1", ...old.slice(0, 3)]);
});

test("the live session keeps its keys past the budget; the older ones go", async ($, on) => {
  const store = cappedStore(on, 8 * MiB, [savedOf("s1", 4), savedOf("old0", 0.5), ["tend:recent", ["old0", "s1"]]]);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.start", (_, e) => e);
  await $.session.start({ source: "resume", cwd: "/p" } as any);
  // The prune runs unawaited.
  await clock.settle();
  expect([...store.keys()]).toEqual([savedOf("s1", 4)[0], "tend:recent"]);
  expect(store.get("tend:recent")).toEqual(["s1"]);
});

test("a store over its cap with no session list shrinks to the current session", async ($, on) => {
  const store = cappedStore(
    on,
    100,
    Array.from({ length: 10 }, (_, i): [string, unknown] => [`tend:old${i}:short`, "x".repeat(20)]),
  );
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.start", (_, e) => e);
  await $.session.start({ source: "startup", cwd: "/p" } as any);
  // The prune runs unawaited.
  await clock.settle();
  expect([...store.keys()]).toEqual(["tend:recent"]);
  expect(store.get("tend:recent")).toEqual(["s1"]);
});

test("the projects' cards outlive the pruning of sessions", async ($, on) => {
  const kept = [{ cwd: "/p", at: 1, card: { facts: ["a"] } }];
  const store = cappedStore(on, 8 * MiB, [savedOf("old0", 4), [PROJECTS_KEY, kept], ["tend:recent", ["old0"]]]);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.start", (_, e) => e);
  await $.session.start({ source: "startup", cwd: "/p" } as any);
  await clock.settle();
  expect([...store.keys()]).toEqual([PROJECTS_KEY, "tend:recent"]);
  expect(store.get(PROJECTS_KEY)).toEqual(kept);
});

test("a project keeps one card, the newest first, 20 projects at most", async () => {
  const card = { facts: ["a"] };
  const kept = Array.from({ length: 20 }, (_, i) => ({ cwd: `/p${i}`, at: i, card }));
  const next = keepProject(kept, { cwd: "/p5", at: 99, card });
  expect(next.map((k) => k.cwd).slice(0, 2)).toEqual(["/p5", "/p0"]);
  expect(next).toHaveLength(20);
  expect(keepProject(kept, { cwd: "/new", at: 99, card }).map((k) => k.cwd)).not.toContain("/p19");
});

test("/facts in a session without facts opens the project's last card; another project's says none", async ($, on) => {
  const store = cappedStore(on, 8 * MiB);
  let id = "s-keep";
  let messages = [said(block('{"facts":["Keep the card"]}'))];
  let cwd = "/p";
  on("session.id", () => ({ value: id }));
  on("session.cwd", () => ({ value: cwd }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.usage", () => NO_MEMORY);
  on("session.messages", () => ({ value: messages }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  const opened: unknown[] = [];
  on("ui.open", (_, e) => (opened.push(e), { value: { isPlaced: true } }) as any);
  const toasts: unknown[] = [];
  on("ui.toast", (_, e) => (toasts.push(e), { value: undefined }));
  const clock = mock.clock(on);
  await $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  await clock.settle();
  expect((store.get(PROJECTS_KEY) as any[]).map((k) => [k.cwd, k.card])).toEqual([["/p", { facts: ["Keep the card"] }]]);
  id = "s-later";
  messages = [];
  await $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  await $.command.run({ command: "facts", args: "" } as any);
  expect(opened).toHaveLength(1);
  expect(toasts).toEqual([]);
  cwd = "/elsewhere";
  await $.command.run({ command: "facts", args: "" } as any);
  expect(opened).toHaveLength(1);
  expect(toasts).toHaveLength(1);
});

// A skill's row as Claude Code adds it, with or without Code Mode: only the folder names the skill.
const row = (dir: string) => `Base directory for this skill: ${dir}\n\nThe skill's body.`;
const loaded = async ($: any, dir: string, agentId?: string) =>
  (
    await $.session.append({
      message: { type: "user", role: "user", isMeta: true, content: [{ type: "text", text: row(dir) }] },
      door: "tool-message",
      origin: { kind: "tool", tool: "unknown" },
      uuid: "u1",
      ...(agentId ? { agentId } : {}),
    })
  ).message.content[0].text;

// The work machine's store, full: the band lost its card, since every write tend awaited threw first.
test("a full store leaves the band its card and a card skill its ask; the refusal shows once", async ($, on) => {
  cappedStore(on, 0);
  mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.cwd", () => ({ value: "/p" }));
  on("session.messages", (_: any, e: any) => ({ value: e?.as === "api" ? [] : [said(block('{"suggestions":["s"],"questions":[{"q":"q?","options":[]}]}'))] }) as any);
  on("command.list", () => ({ value: [{ name: "hope:intent" }] as any }));
  on("command.register", (_, e) => ({ value: { command: e.name } }));
  const toasts: unknown[] = [];
  on("ui.toast", (_, e) => (toasts.push(e), { value: undefined }));
  on("session.append", (_, e, next) => next(e));
  on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
  const band = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AbovePrompt", props: { bodyColumns: 80 } as any });
  const chips = (await band.findAll({ type: "Button" })).map((b) => b.key);
  expect(chips).toEqual(["chip:questions", "chip:suggestions"]);
  expect(await loaded($, "/plugins/cache/moo-md/hope/13.11.0/skills/intent")).toContain(CARD_FORMAT);
  const prompt = await $.prompt.submit({ text: "/hope:intent tidy it", origin: { kind: "composer" } } as any);
  expect((prompt as any).context).toContain(CARD_FORMAT);
  expect(toasts).toHaveLength(1);
});

// On the work machine's full store, reading every value took 7.7 s of the 9 s before a resumed
// session's replies drew short.
test("a resumed session's replies draw short before the store is pruned", async ($, on) => {
  // The prune lists the keys, then reads every value: held here until the reply has drawn.
  let release = () => {};
  const listed = new Promise<void>((r) => (release = r));
  const short = { [textKey(WALL)]: "No tool checks sung words yet." };
  const store = cappedStore(on, 8 * MiB, [["tend:s1:short", short], ["tend:old0:short", {}], ["tend:recent", ["old0", "s1"]]], listed);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("session.start", (_, e) => e);
  let shown = "";
  on("ui.render", (_, e) => {
    shown = (e.props as any).text;
    return { type: "Box", props: {} } as any;
  });
  await $.session.start({ source: "resume", cwd: "/p" } as any);
  await (await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: WALL } as any })).drawn();
  expect(shown).toBe(short[textKey(WALL)]);
  release();
  await clock.settle();
  expect(store.get("tend:recent")).toEqual(["s1", "old0"]);
});

test("a headless session keeps nothing, so it pushes no live session out", async ($, on) => {
  const live = Array.from({ length: 20 }, (_, i) => `live${i}`);
  const store = new Map<string, unknown>([["tend:recent", live]]);
  on("store.get", (_, e) => ({ value: store.get(e.key) }));
  on("store.set", (_, e) => (store.set(e.key, e.value), { value: undefined }));
  on("store.delete", (_, e) => (store.delete(e.key), { value: undefined }));
  on("store.keys", () => ({ value: [...store.keys()] }));
  on("session.id", () => ({ value: "headless" }));
  on("session.surfaces", () => ({ value: [] }));
  on("env.get", () => ({ value: undefined }));
  on("session.start", (_, e) => e);
  await $.session.start({ source: "startup", cwd: "/p" } as any);
  expect(store.get("tend:recent")).toEqual(live);
});

test("a second answer to a question swaps the first in place; the rest of the prompt stays", async () => {
  const opts = ["yes", "yes, later", "no"];
  expect(swapAnswer("", 1, opts, "no")).toBeUndefined();
  expect(swapAnswer("q2: yes ", 1, opts, "no")).toBeUndefined();
  expect(swapAnswer("q1: yes because x\nq2: no ", 1, opts, "no")).toBe("q1: no because x\nq2: no ");
  expect(swapAnswer("q1: yes, later q2: yes ", 1, opts, "no")).toBe("q1: no q2: yes ");
  expect(swapAnswer("q1: no ", 1, opts, "no")).toBe("q1: no ");
});

test("clicking answers to two questions: each fills its own line once, a changed one swaps in place", async ($, on) => {
  mock.store(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  const qs = [{ q: "Ship?", options: ["yes", "no"] }, { q: "Where?", options: ["main", "branch"] }];
  on("session.messages", () => ({ value: [said(block(JSON.stringify({ questions: qs })))] }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  let box = "";
  on("prompt.read", () => ({ value: { text: box, cursor: box.length } }));
  on("prompt.fill", (_, e) => {
    box = e.mode === "replace" ? e.text : box + e.text;
    return { isFilled: true };
  });
  // No pane is placed, so a chip unfolds its card in the band.
  on("ui.open", () => ({ value: { isPlaced: false, reason: "no panes here" } }) as any);
  on("ui.close", () => ({ value: undefined }));
  await $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  for (const surface of ["terminal", "desktop"] as const) {
    box = "";
    const band = await $.ui.mount({ plugin: "hunch", surface, component: "AbovePrompt", props: { bodyColumns: 80 } as any });
    const click = (key: string) => band.press({ key });
    await click("chip:questions");
    await click("answer:0:0");
    expect(box).toBe("q1: yes ");
    await click("answer:1:0");
    expect(box).toBe("q1: yes \nq2: main ");
    await click("answer:0:1");
    expect(box).toBe("q1: no \nq2: main ");
    await click("answer:1:1");
    expect(box).toBe("q1: no \nq2: branch ");
    await click("answer:1:1");
    expect(box).toBe("q1: no \nq2: branch ");
    await click("chip:questions");
  }
});

/* A chip's card unfolds above the prompt, never in a pane: a pane docked beside the transcript for
 * two questions felt heavy, and one closed by its own close line never opened again (2026-12-12). */
describe("a chip", () => {
  const qs = [{ q: "Ship?", options: ["yes", "no"] }];
  const CARD = ["question:0", "answer:0:0", "answer:0:1"];
  const setup = (on: any) => {
    mock.store(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.usage", () => NO_MEMORY);
    on("session.messages", () => ({ value: [said(block(JSON.stringify({ questions: qs })))] }));
    on("turn.complete", (_: any, e: any) => ({ text: e.answer }));
    on("command.register", (_: unknown, e: { name: string }) => ({ value: { command: e.name } }));
    let box = "";
    on("prompt.read", () => ({ value: { text: box, cursor: box.length } }));
    on("prompt.fill", (_: any, e: any) => ((box += e.text), { isFilled: true }));
    const open = new Set<string>();
    on("ui.open", (_: any, e: any) => {
      open.add(e.id);
      return { value: { isPlaced: true } };
    });
    on("ui.close", (_: any, e: any) => (open.delete(e.id), { value: undefined }));
    const toasts: unknown[] = [];
    on("ui.toast", (_: any, e: any) => (toasts.push(e), { value: undefined }));
    return { open, toasts };
  };
  const drawn = async (band: any) => {
    const keyed: { key?: string; type: string; text: string }[] = await band.findAll({});
    const chips = keyed.filter((k) => k.type === "Button" && k.key?.startsWith("chip:"));
    return {
      chips: await Promise.all(chips.map(async (c) => [c.key, !!(await band.find({ type: "Text", text: c.text }))?.props.bold])),
      card: keyed.filter((k) => /^(question|answer):/.test(k.key ?? "")).map((k) => k.key),
    };
  };
  const turn = ($: any) => $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });

  test("a press unfolds its card under the chips, with no toast and no pane, where one would be placed too; a second press folds it", async ($, on) => {
    const { open, toasts } = setup(on);
    await turn($);
    const band = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AbovePrompt", props: { bodyColumns: 142 } as any });
    await band.press({ key: "chip:questions" });
    expect(await drawn(band)).toEqual({ chips: [["chip:questions", true]], card: CARD });
    expect(toasts).toEqual([]);
    expect([...open]).toEqual([]);
    await band.press({ key: "chip:questions" });
    expect(await drawn(band)).toEqual({ chips: [["chip:questions", false]], card: [] });
  });

});

describe("ideas", () => {
  const ideas = [
    { by: "Tufte", idea: "one aligned row per file", why: "the eye compares what lines up", test: "now vs rows: wins if read once", chosen: true },
    { by: "Orwell", idea: "at most five lines", chosen: false },
  ];
  test("an idea needs who and what; a bad why, test or chosen drops it", async () => {
    expect(cleanCard({ ideas: [...ideas, { by: "X" }, { by: "Y", idea: "z", why: 3 }, { by: "Z", idea: "z", chosen: "yes" }] }).ideas).toEqual(ideas);
  });
  test("a dropped idea is not bold; a chosen one is", async () => {
    const strong = cardRows({ ideas }, "ideas").flat().filter((i) => i.strong).map((i) => i.id);
    expect(strong).toEqual(["probe:idea 1"]);
  });
  test("the names are one column; only the ideas take a click; the why and test sit under the idea", async () => {
    const body = cardRows({ ideas }, "ideas");
    expect(body.flat().filter((i) => i.kind === "line").map((i) => i.id)).toEqual(["probe:idea 1", "probe:idea 2"]);
    // Each row leads with the names' column, so the ideas and the notes under them line up.
    expect(body.filter((r) => r.length).every((r) => r[0]?.column)).toBe(true);
  });
  test("consult is asked for its ideas as a card; another card skill for the session's", async ($, on) => {
    mock.store(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("command.list", () => ({ value: [{ name: "hope:consult" }, { name: "hope:intent" }] as any }));
    on("session.append", (_, e, next) => next(e));
    expect(await loaded($, "/repos/moo.md/hope/skills/consult")).toEndWith(IDEAS_FORMAT);
    expect(await loaded($, "/repos/moo.md/hope/skills/intent")).toEndWith(CARD_FORMAT);
    expect(await loaded($, "/repos/moo.md/hope/skills/intent", "agent-1")).toBe(row("/repos/moo.md/hope/skills/intent"));
  });
  test("ideas and facts are no chip; /ideas and /facts open them in the pane, or say there are none", async ($, on) => {
    mock.store(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.cwd", () => ({ value: "/p" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.usage", () => NO_MEMORY);
    on("session.messages", () => ({ value: [said(block(JSON.stringify({ ideas })))] }));
    on("ui.invalidate", () => ({ value: undefined }));
    on("turn.complete", (_, e) => ({ text: e.answer }));
    const opened: unknown[] = [];
    on("ui.open", (_, e) => (opened.push(e), { value: { isPlaced: true } }) as any);
    const toasts: unknown[] = [];
    on("ui.toast", (_, e) => (toasts.push(e), { value: undefined }));
    await $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
    expect(model({ ideas }).chips).toEqual([]);
    await $.command.run({ command: "ideas", args: "" } as any);
    expect(opened).toHaveLength(1);
    await $.command.run({ command: "facts", args: "" } as any);
    expect(opened).toHaveLength(1);
    expect(toasts).toHaveLength(1);
  });
  test("clicking an idea puts its stem in the prompt", async ($, on) => {
    mock.store(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.messages", () => ({ value: [said(block(JSON.stringify({ ideas })))] }));
    on("ui.invalidate", () => ({ value: undefined }));
    on("ui.open", () => ({ value: { isPlaced: true } }) as any);
    on("turn.complete", (_, e) => ({ text: e.answer }));
    let box = "";
    on("prompt.read", () => ({ value: { text: box, cursor: box.length } }));
    on("prompt.fill", (_, e) => {
      box = e.mode === "replace" ? e.text : box + e.text;
      return { isFilled: true };
    });
    await $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
    await $.command.run({ command: "ideas", args: "" } as any);
    for (const surface of ["terminal", "desktop"] as const) {
      box = "";
      const pane = await $.ui.mount({ plugin: "hunch", surface, component: "Pane", requestId: "tend", props: { bodyColumns: 80 } as any });
      await pane.press({ key: "probe:idea 2" });
      expect(box).toBe("idea 2: ");
    }
  });
});

// The shape of a consult reply that drew as raw text (2026-11-02): no reply bullet, its ideas
// flush left, its table as pipe rows. Every part of it: chosen, open and dropped ideas, the win,
// a table, the next action, the card.
const CONSULT = [
  "1. Mostafa — **Open the verse on the title**",
  "   *His hooks open on the title; this verse buries it.*",
  "   Chosen because the hook is the title",
  "",
  "2. Ruby — **End on the bridge, a bar late**",
  "   *The turn lands late, so the ear waits for it.*",
  "",
  "3. Wegz — Leave a line open",
  "   *No side takes the open line.*",
  "   Doesn't apply because the verse is full",
  "",
  "Win: you pick the take blind.",
  "",
  "Idea 2 is yours to decide:",
  "",
  "| bridge → | gains | costs |",
  "|---|---|---|",
  "| a bar late | the turn lands | one more bar |",
  "| on time (today) | no change | the turn blurs |",
  "",
  "Next: choose late or on time for idea 2, and I'll write ideas 1–2 into the song.",
  "",
  "```card",
  JSON.stringify({
    ideas: [
      { by: "Mostafa", idea: "Open the verse on the title", why: "His hooks open on the title.", chosen: true },
      { by: "Ruby", idea: "End on the bridge, a bar late", why: "The turn lands late." },
      { by: "Wegz", idea: "Leave a line open", why: "No side takes it.", chosen: false },
    ],
    questions: [{ q: "Where does the bridge end?", options: ["a bar late", "on time"] }],
  }),
  "```",
].join("\n");

describe("a reply that ends on ideas", () => {
  const SHORT = "| idea | by |\n|---|---|\n| open on the title | Mostafa |\n| end the bridge a bar late | Ruby |\n| leave a line open | Wegz |\n\nNext: choose late or on time for idea 2; ideas 1–2 then go in the song.";
  // What Claude Code's own drawing was handed, and the reply as tend drew it.
  const setup = ($: any, on: any, shortForm = SHORT) => {
    mock.store(on);
    const clock = mock.clock(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.messages", () => ({ value: [{ role: "user", text: "/hope:consult", toolUses: [] }, said(CONSULT)] }));
    on("ui.invalidate", () => ({ value: undefined }));
    on("ui.toast", () => ({ value: undefined }));
    on("model.complete", () => ({ value: { isAnswered: true, text: shortForm, usage: {} } }) as any);
    const host: string[] = [];
    on("ui.render", (_: any, e: any) => {
      host.push(e.props.text);
      return { type: "Box", props: {} } as any;
    });
    on("turn.complete", (_: any, e: any) => ({ text: e.answer }));
    const mount = async (surface: "terminal" | "desktop" = "terminal") => {
      host.length = 0;
      const reply = await $.ui.mount({ plugin: "hunch", surface, component: "AssistantMessage", props: { text: CONSULT, isFirstOfReply: true } as any });
      await reply.drawn();
      return reply;
    };
    return { clock, host, mount };
  };
  const md = async (reply: any, dim: boolean) =>
    (await reply.findAll({ type: "Markdown" })).filter((m: any) => !!m.props.dimColor === dim).map((m: any) => m.props.text);

  test("Claude Code draws its first idea, ⏺ and all; the card shows nowhere", async ($, on) => {
    const { host, mount } = setup($, on);
    const reply = await mount();
    expect(host).toEqual(["1. Mostafa — **Open the verse on the title**"]);
    expect(JSON.stringify(await reply.drawn())).not.toContain("```card");
  });
  test("a dropped idea dims whole; an open one draws as written", async ($, on) => {
    const { mount } = setup($, on);
    const reply = await mount();
    expect(await md(reply, true)).toContain("3. Wegz — Leave a line open");
    expect(await md(reply, true)).toContain("Doesn't apply because the verse is full");
    expect(await md(reply, false)).toContain("2. Ruby — **End on the bridge, a bar late**");
  });
  test("\"Chosen because\" is green, under its idea", async ($, on) => {
    const { mount } = setup($, on);
    const reply = await mount();
    const chosen = await reply.find({ type: "Text", text: "Chosen because the hook is the title" });
    expect(chosen?.props.color).toBe("success");
  });
  test("every line after the list fades, the table one drawn block", async ($, on) => {
    const { mount } = setup($, on);
    const reply = await mount();
    const after = (await md(reply, true)).find((t: string) => t.startsWith("Win:"));
    expect(after).toContain("| bridge → | gains | costs |\n|---|---|---|");
    expect(after).toContain("Next: choose late or on time for idea 2");
  });
  test("its short form draws as Claude Code draws it", async ($, on) => {
    const { clock, host, mount } = setup($, on);
    await $.turn.complete({ answer: CONSULT, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
    await clock.settle();
    await mount();
    expect(host).toEqual([SHORT]);
  });
  test("a short form that keeps the ideas keeps their tones", async ($, on) => {
    const kept = "1. Mostafa — **Open on the title**\n   Chosen because the hook is the title\n2. Ruby — **End on the bridge, late**\n3. Wegz — Leave a line open\n\nNext: choose late or on time for idea 2; ideas 1–2 then go in the song.";
    const { clock, host, mount } = setup($, on, kept);
    await $.turn.complete({ answer: CONSULT, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
    await clock.settle();
    const reply = await mount();
    expect(host).toEqual(["1. Mostafa — **Open on the title**"]);
    expect(await md(reply, true)).toEqual(["3. Wegz — Leave a line open", "Next: choose late or on time for idea 2; ideas 1–2 then go in the song."]);
    expect((await reply.find({ type: "Text", text: "Chosen because the hook is the title" }))?.props.color).toBe("success");
    expect(await reply.find({ text: /Open the verse/ })).toBeUndefined();
  });
  test("a surface with no ⏺ gutter gets the reply as markdown, card cut", async ($, on) => {
    const { host, mount } = setup($, on);
    await mount("desktop");
    expect(host).toEqual([stripCards(CONSULT)]);
  });
});

test("a consult reply splits where its tones change", async () => {
  expect(ideaSegments(stripCards(CONSULT))).toEqual([
    { md: "1. Mostafa — **Open the verse on the title**", tone: "plain" },
    { md: "*His hooks open on the title; this verse buries it.*", tone: "dim", under: 3 },
    { md: "Chosen because the hook is the title", tone: "chosen", under: 3 },
    { md: "", tone: "plain" },
    { md: "2. Ruby — **End on the bridge, a bar late**", tone: "plain" },
    { md: "*The turn lands late, so the ear waits for it.*", tone: "dim", under: 3 },
    { md: "", tone: "plain" },
    { md: "3. Wegz — Leave a line open", tone: "dim" },
    { md: "*No side takes the open line.*", tone: "dim", under: 3 },
    { md: "Doesn't apply because the verse is full", tone: "dim", under: 3 },
    { md: "", tone: "plain" },
    { md: "Win: you pick the take blind.\n\nIdea 2 is yours to decide:\n\n| bridge → | gains | costs |\n|---|---|---|\n| a bar late | the turn lands | one more bar |\n| on time (today) | no change | the turn blurs |\n\nNext: choose late or on time for idea 2, and I'll write ideas 1–2 into the song.", tone: "dim" },
  ]);
});

test("a question after the list stays bright, a blank row apart", async () => {
  expect(ideaSegments("1. Ruby — **end on the bridge**\n\nWin: louder.\n\nDo you want it late?")).toEqual([
    { md: "1. Ruby — **end on the bridge**", tone: "plain" },
    { md: "", tone: "plain" },
    { md: "Win: louder.", tone: "dim" },
    { md: "", tone: "plain" },
    { md: "Do you want it late?", tone: "plain" },
  ]);
});

describe("short replies", () => {
  const long = "word ".repeat(40);
  test("prose leaves out tables and fenced code", async () => {
    expect(prose("lead\n| a | b |\n|---|---|\n| 1 | 2 |\n```\ncode\n```\ntail")).toBe("lead\n\ntail");
  });
  test("only prose past two 80-column lines is shortened", async () => {
    expect(wantsShort(long, "status?")).toBe(true);
    expect(wantsShort("short line", "status?")).toBe(false);
    expect(wantsShort(`| row |\n${"| x |\n".repeat(60)}`, "status?")).toBe(false);
  });
  test("a reply the user asked to be long stays long", async () => {
    expect(wantsShort(long, "explain how it works")).toBe(false);
    expect(wantsShort(long, "walk me through it")).toBe(false);
  });
  test("the key tells replies apart and repeats for the same one", async () => {
    expect(textKey(long)).toBe(textKey(long));
    expect(textKey(long)).not.toBe(textKey(long + "."));
  });
});

describe("the redraw's passes", () => {
  test("a cover list's items are its lines, list markers dropped", () => {
    expect(coverItems("- the ask: pick A or B\n2. 80 tests pass\n\n• next: merge")).toEqual(["the ask: pick A or B", "80 tests pass", "next: merge"]);
  });
  test("numbers, `code` and links are kept as written; a list's numbering and numbers inside code or links are not", () => {
    expect(wordForWord("1. Run `bun test:2`: 80 pass in 2.5 s.\n2. See https://example.com/pr/93.")).toEqual(["`bun test:2`", "https://example.com/pr/93", "80", "2.5"]);
  });
  test("noise never has to stay: commit hashes, ids and dates, bare or in `code`", () => {
    expect(wordForWord("Merged `4d734dd` (#93) on 2026-09-28T21:09:44Z, Oct 14 and 3 Nov 2026, run 1794863341431, session 052de2d7-d518-4562-8dd0-f2c4cac5414d.")).toEqual([]);
  });
  test("a short form lacks a name it never says, and a number none of its own numbers matches", () => {
    expect(lostTokens("80 pass, 1 skipped, by Fowler", "80 pass, 10 skipped", ["Fowler"])).toEqual(["Fowler", "1"]);
  });

  const REPLY = "a".repeat(300);
  const pass = (chars: number, found: Partial<Pass> = {}): Pass => ({ text: "a".repeat(chars), capped: false, lost: [], missing: [], ...found });
  test("a pass that keeps all and saves some is cut again, until the last pass shows", () => {
    const passes = Array.from({ length: MAX_PASSES - 1 }, (_, i) => pass(200 - 50 * i));
    const last = pass(200 - 50 * MAX_PASSES);
    expect(nextStep(REPLY, [], pass(200), false)).toEqual({ kind: "cut" });
    expect(nextStep(REPLY, passes, last, false)).toEqual({ kind: "show", pass: last });
  });
  test("a pass that loses a token, is cut off at its cap, or saves nothing backs off to the pass before", () => {
    const first = pass(200);
    for (const failed of [pass(100, { lost: ["80"] }), pass(100, { capped: true }), pass(200)])
      expect(nextStep(REPLY, [first], failed, false)).toEqual({ kind: "show", pass: first });
  });
  test("a first pass that fails keeps the reply long, naming its fault", () => {
    expect(nextStep(REPLY, [], pass(100, { lost: ["Fowler", "80"] }), false)).toEqual({ kind: "long", why: "lost a token" });
  });
  test("an item the label calls missing backs a pass off only while the label gates", () => {
    const left = pass(200, { missing: ["the ask"] });
    expect(nextStep(REPLY, [], left, false)).toEqual({ kind: "cut" });
    expect(nextStep(REPLY, [], left, true)).toEqual({ kind: "long", why: "left an item out" });
  });
});

describe("a redraw whose second pass drops a number", () => {
  const LONG = "The suite ran on the branch, and 80 tests pass. The build ran too, and it finished without a warning or an error of any kind. Two choices are open, and both change the release. Which do I take: ship now, or wait for review?";
  const COVER = "80 tests pass\nship now or wait for review";
  const KEEPS_NUMBER = "80 tests pass and the build is clean. Ship now, or wait for review?";
  const DROPS_NUMBER = "Tests pass. Ship now, or wait?";
  const setup = ($: any, on: any) => {
    const store = cappedStore(on, MiB);
    const clock = mock.clock(on);
    on("session.id", () => ({ value: "s1" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.usage", () => NO_MEMORY);
    on("session.messages", () => ({ value: [{ role: "user", text: "status?", toolUses: [] }, said(LONG)] }));
    on("ui.invalidate", () => ({ value: undefined }));
    const toasts: string[] = [];
    on("ui.toast", (_: any, e: any) => (toasts.push(e.text), { value: undefined }));
    const asked: { model: string; prompt: string }[] = [];
    on("model.complete", (_: any, e: any) => {
      asked.push({ model: e.model, prompt: e.prompt });
      const text = e.prompt.startsWith("List") ? COVER : e.prompt.includes(LONG) ? KEEPS_NUMBER : DROPS_NUMBER;
      return { value: { isAnswered: true, text, usage: {} } } as any;
    });
    on("model.classify", () => ({ value: "missing" }));
    let shown = "";
    on("ui.render", (_: any, e: any) => {
      shown = e.props.text;
      return { type: "Box", props: {} } as any;
    });
    on("turn.complete", (_: any, e: any) => ({ text: e.answer }));
    const redrawn = async () => {
      await $.turn.complete({ answer: LONG, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
      await clock.settle();
      await (await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: LONG } as any })).drawn();
      return { shown, toasts, store };
    };
    return { redrawn, asked };
  };
  test("shows the first pass, the last that kept every number", async ($, on) => {
    expect((await setup($, on).redrawn()).shown).toBe(KEEPS_NUMBER);
  });
  test("Sonnet lists what the reply must cover, and Haiku writes each pass", async ($, on) => {
    const { redrawn, asked } = setup($, on);
    await redrawn();
    expect(asked.map((a) => a.model)).toEqual(["sonnet", "haiku", "haiku"]);
  });
  test("each pass is told to keep, in the reply's own words, what the user acts on", async ($, on) => {
    const { redrawn, asked } = setup($, on);
    await redrawn();
    expect(asked.slice(1).map((a) => a.prompt.includes(MUST_KEEP))).toEqual([true, true]);
  });
  test("a label below its bar keeps what it calls missing beside the short form, and shows nothing", async ($, on) => {
    const { toasts, store } = await setup($, on).redrawn();
    expect(store.get("tend:s1:flagged")).toEqual({ [textKey(LONG)]: ["80 tests pass", "ship now or wait for review"] });
    expect(toasts).toEqual([]);
  });
});

// A real reply the user called a wall of text (a songs session, 2026-09-25), cut short.
const WALL = "The last research agent is back. No tool can check sung Egyptian Arabic word by word yet, and no candidate has been tested on singing. The work order above still waits on your answer.\n\nThree chains are worth building:\n\n1. **Free chain.**\n   - It runs on this Mac.\n   - It pulls out the vocal and finds each word's timing.\n   - Then it compares the sounds a phonetic recogniser hears (ZIPA) against the sounds I write by hand from your Franco.\n   - It is the only one of the three that can hear g against j, or a glottal stop against q.\n2. **Azure pronunciation scorer.**\n   - It lists Egyptian Arabic and scores each word against the lyric.\n   - It needs the least building.\n   - It gives no sound-by-sound detail for Arabic, so it catches blurred or wrong words, not accent.\n   - It is paid per hour of audio.\n3. **Two speech-to-text tools agreeing.** This measures whether a word comes ac";

test("a long reply is redrawn short once its turn ends, and /long shows it whole again", async ($, on) => {
  mock.store(on);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.messages", () => ({ value: [{ role: "user", text: "we need to research avalable tools", toolUses: [] }, said(WALL)] }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("ui.toast", () => ({ value: undefined }));
  const asks: string[] = [];
  on("model.complete", (_, e) => {
    asks.push(e.prompt);
    return { value: { isAnswered: true, text: "No tool checks sung words yet. Which chain do I build?", usage: {} } } as any;
  });
  let shown = "";
  on("ui.render", (_, e) => {
    shown = (e.props as any).text;
    return { type: "Box", props: {} } as any;
  });
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await $.turn.complete({ answer: WALL, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  // The short form is asked for unawaited: the turn ends before it comes back.
  await clock.settle();
  expect(asks[0]).toContain(WALL);
  const reply = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: WALL } as any });
  await reply.drawn();
  expect(shown).toContain("Which chain do I build?");
  await $.command.run({ command: "long", args: "" } as any);
  await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: WALL } as any });
  expect(shown).toContain("Three chains are worth building");
});

test("the Asks list stays whole, as written, under a reply redrawn short, and the redraw never sees it", async ($, on) => {
  mock.store(on);
  const clock = mock.clock(on);
  const LIST = "Asks\n1. ✓ shape each lesson — 7 Pads, picks checked\n2. ◐ pick a chain — working\n3. ! say which chain — yours: pick one";
  const answer = `${WALL}\n\n${LIST}`;
  on("session.id", () => ({ value: "s1" }));
  on("session.cwd", () => ({ value: "/p" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.usage", () => NO_MEMORY);
  on("session.messages", () => ({ value: [{ role: "user", text: "we need to research avalable tools", toolUses: [] }, said(answer)] }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("ui.toast", () => ({ value: undefined }));
  const prompts: string[] = [];
  on("model.complete", (_, e) => {
    prompts.push(e.prompt);
    return { value: { isAnswered: true, text: "No tool checks sung words yet. Which chain do I build?", usage: {} } } as any;
  });
  let shown = "";
  on("ui.render", (_, e) => {
    shown = (e.props as any).text;
    return { type: "Box", props: {} } as any;
  });
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await $.turn.complete({ answer, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  await clock.settle();
  expect(prompts[0]).toContain(WALL);
  expect(prompts.filter((p) => p.includes("shape each lesson"))).toEqual([]);
  const reply = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: answer } as any });
  await reply.drawn();
  expect(shown).toBe(`No tool checks sung words yet. Which chain do I build?\n\n${LIST}`);
});

// Two real 7,000-character replies (a songs session, 2026-09-28) came back cut mid-table, their ask gone.
test("a short form that fills its token cap is dropped, and the reply stays long", async ($, on) => {
  mock.store(on);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.usage", () => NO_MEMORY);
  on("session.messages", () => ({ value: [{ role: "user", text: "we need to research avalable tools", toolUses: [] }, said(WALL)] }));
  on("ui.invalidate", () => ({ value: undefined }));
  const toasts: unknown[] = [];
  on("ui.toast", (_, e) => {
    toasts.push(e);
    return { value: undefined };
  });
  on("model.complete", () => ({ value: { isAnswered: true, text: "No tool checks sung words yet. | 40", usage: { output_tokens: SHORT_CAP } } }) as any);
  let shown = "";
  on("ui.render", (_, e) => {
    shown = (e.props as any).text;
    return { type: "Box", props: {} } as any;
  });
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await $.turn.complete({ answer: WALL, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  await clock.settle();
  expect(toasts).toEqual([]);
  const reply = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: WALL } as any });
  await reply.drawn();
  expect(shown).toContain("Three chains are worth building");
});

// A real consult reply (the consult take, 2026-11-04) and the short form its pane drew: only Fowler's idea of 5.
const CONSULT_TAKE = "1. Fowler — **Add one contract test that runs on the fake and real client**\n   *The fake lied because nothing ever held it up against the service*\n   Chosen because it removes the cause of Oct 14 and keeps the fast tests\n\n2. Humble — **Run that contract against staging on a timer**\n   *Payments' deploy caused the drift, so our commits can't trigger it*\n   win: drift shows up within the hour, not 31 hours later\n   Chosen because e2e on PRs would still wait for our next push\n\n3. Freeman — **Keep `test/unit` as the 2 s PR gate; e2e stays on main**\n   *The tests did their job; the fake they trusted was wrong*\n   win: PR feedback takes 2 s, not 14 min that can't run locally\n   Chosen because proposal steps 1 and 3 cost speed and don't fix drift\n\n4. Evans — Move the `state === \"succeeded\"` check into `payments.js`\n   *A layer that translates their words into ours keeps drift in one file*\n   Doesn't apply because idea 1 already catches drift (Musashi's razor)\n\n5. Beck — **Add a unit test for a `pending` charge**\n   *v3 has three states, the code handles two, and no test covers the third*\n   win: no customer with a pending charge gets dunning emails\n\nWin: a payments shape change fails a test before customers notice it\n\nYour teammate has the cause right and the fix wrong. The fake drifted, and deleting the fast tests doesn't stop that. So I wrote idea 1:\n\n| piece | status | note |\n|---|---|---|\n| `test/contract/payments.test.js` | tested | fails on Oct 14's `{ status: \"ok\" }` fake |\n| real-client side | skipped | `PAYMENTS_STAGING_URL` is a name I made up |\n| `npm test` now runs the contract | tested | 5 pass, 1 skipped |\n\nGaps: I don't know the payments staging URL. I also don't know whether staging takes direct charges. And `pending` → `\"unpaid\"` is a business call I left open.\n\nNext: decide whether a `pending` charge marks the invoice paid or open. Then set `PAYMENTS_STAGING_URL` in CI and schedule the contract test.\n\n```card\n{\"ideas\":[{\"by\":\"Fowler\",\"idea\":\"Add one contract test that runs on the fake and real client\",\"why\":\"The fake lied because nothing ever held it up against the service\",\"chosen\":true},{\"by\":\"Humble\",\"idea\":\"Run that contract against staging on a timer\",\"why\":\"Payments' deploy caused the drift, so our commits can't trigger it\",\"test\":\"drift shows up within the hour, not 31 hours later\",\"chosen\":true},{\"by\":\"Freeman\",\"idea\":\"Keep test/unit as the 2 s PR gate; e2e stays on main\",\"why\":\"The tests did their job; the fake they trusted was wrong\",\"test\":\"PR feedback takes 2 s, not 14 min that can't run locally\",\"chosen\":true},{\"by\":\"Evans\",\"idea\":\"Move the state === \\\"succeeded\\\" check into payments.js\",\"why\":\"A layer that translates their words into ours keeps drift in one file\",\"chosen\":false},{\"by\":\"Beck\",\"idea\":\"Add a unit test for a pending charge\",\"why\":\"v3 has three states, the code handles two, and no test covers the third\",\"test\":\"no customer with a pending charge gets dunning emails\"}],\"questions\":[{\"q\":\"Should a pending charge mark the invoice paid, open, or unpaid?\",\"options\":[\"open\",\"paid\",\"unpaid (today's behavior)\"]}]}\n```";
const CONSULT_TAKE_SHORT = "1. Fowler — **Add one contract test that runs on the fake and real client**\n\n| piece | status | note |\n|---|---|---|\n| `test/contract/payments.test.js` | tested | fails on the `{ status: \"ok\" }` fake |\n| real-client side | skipped | `PAYMENTS_STAGING_URL` is a placeholder name I made up |\n| `npm test` now runs the contract | tested | 5 pass, 1 skipped |\n\nI don't know the payments staging URL.\nI don't know whether staging takes direct charges.\nMapping `pending` to `\"unpaid\"` is a business call I left open.\n\nNext: decide whether a `pending` charge marks the invoice paid or open.\nThen set `PAYMENTS_STAGING_URL` in CI.\nThen schedule the contract test.";

test("a short form that drops an idea is dropped, and the reply stays long", async ($, on) => {
  mock.store(on);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.usage", () => NO_MEMORY);
  on("session.messages", () => ({ value: [{ role: "user", text: "/hope:consult A teammate wants to delete our unit tests", toolUses: [] }, said(CONSULT_TAKE)] }));
  on("ui.invalidate", () => ({ value: undefined }));
  const toasts: any[] = [];
  on("ui.toast", (_, e) => {
    toasts.push(e);
    return { value: undefined };
  });
  on("model.complete", () => ({ value: { isAnswered: true, text: CONSULT_TAKE_SHORT, usage: {} } }) as any);
  const host: string[] = [];
  on("ui.render", (_, e) => {
    host.push((e.props as any).text);
    return { type: "Box", props: {} } as any;
  });
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await $.turn.complete({ answer: CONSULT_TAKE, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  await clock.settle();
  expect(toasts).toEqual([]);
  const reply = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: CONSULT_TAKE, isFirstOfReply: true } as any });
  expect(JSON.stringify(await reply.drawn())).toContain("Beck");
});

test("a short form no shorter than the reply is dropped, and the reply shows as written", async ($, on) => {
  mock.store(on);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.usage", () => NO_MEMORY);
  on("session.messages", () => ({ value: [{ role: "user", text: "we need to research avalable tools", toolUses: [] }, said(WALL)] }));
  on("ui.invalidate", () => ({ value: undefined }));
  const toasts: unknown[] = [];
  on("ui.toast", (_, e) => {
    toasts.push(e);
    return { value: undefined };
  });
  const reworded = WALL.replace("The last research agent is back.", "The final research agent has come back.");
  on("model.complete", () => ({ value: { isAnswered: true, text: reworded, usage: {} } }) as any);
  let shown = "";
  on("ui.render", (_, e) => {
    shown = (e.props as any).text;
    return { type: "Box", props: {} } as any;
  });
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await $.turn.complete({ answer: WALL, durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  await clock.settle();
  expect(toasts).toHaveLength(0);
  const reply = await $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AssistantMessage", props: { text: WALL } as any });
  await reply.drawn();
  expect(shown).toBe(WALL);
});

test("a prompt carries to Claude the band's questions it answers, numbered after Claude's own; the rest stay out", async () => {
  const unheard = [{ q: "Keep A?", options: ["keep", "drop"] }, { q: "Keep B?", options: ["keep", "drop"] }];
  expect(answeredContext("q3: drop, and q12: x", 1, unheard)).toBe(
    "The user's prompt answers questions the band asked them, which you never asked:\nq3: Keep B?",
  );
  expect(answeredContext("go on", 1, unheard)).toBeUndefined();
});

// A card's steps as Claude writes them: a command, a bare name, and a step no skill answers.
const STEP_NAMES = ["hope:intent", "hope:deepen", "hope:readback"];
const deepen = { skill: "hope:deepen", when: "before the work order" };
const readback = { skill: "hope:readback", when: "on the work order" };
const STEPS = block(JSON.stringify({ steps: [{ ...deepen, skill: "/hope:deepen" }, { ...readback, skill: "readback" }, { skill: "work order", when: "after deepen" }] }));
const user = (text: string) => ({ role: "user", content: [{ type: "text", text }] });
const reply = (text: string) => ({ role: "assistant", content: [{ type: "text", text }] });
const loads = (skill: string) => user(row(`/plugins/cache/moo-md/hope/14.0.1/skills/${skill}`));

test("a step needs its skill and when it runs", () => {
  expect(cleanCard({ steps: [deepen, { skill: "hope:readback" }, { when: "later" }, "hope:judge"] })).toEqual({ steps: [deepen] });
});

describe("the steps a card owes", () => {
  test("are the newest card's that lists any, each as its command; one no command answers is none", () => {
    expect(owedSteps([loads("intent"), reply(STEPS), reply(block('{"facts":["f"]}'))], STEP_NAMES)).toEqual([deepen, readback]);
    expect(owedSteps([reply(STEPS), reply(block('{"steps":[]}'))], STEP_NAMES)).toEqual([]);
    expect(owedSteps([reply("No card.")], STEP_NAMES)).toEqual([]);
  });
  test("lose each whose skill loads after the card, never one loaded before it or a row a reply quotes", () => {
    expect(owedSteps([loads("deepen"), reply(STEPS), reply(row("/x/hope/skills/readback")), loads("deepen")], STEP_NAMES)).toEqual([readback]);
  });
});

test("the user's own prompt carries the steps the card still owes until each one's skill loads; a compaction replays only those", async ($, on) => {
  mock.store(on);
  mock.clock(on);
  on("session.id", () => ({ value: "s-steps" }));
  on("session.cwd", () => ({ value: "/p" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("env.get", () => ({ value: undefined }));
  on("session.usage", () => NO_MEMORY);
  on("ui.invalidate", () => ({ value: undefined }));
  on("command.list", () => ({ value: STEP_NAMES.map((name) => ({ name })) as any }));
  let api = [reply(STEPS)];
  const plain = () => api.map((m) => ({ role: m.role, text: m.content.map((b) => b.text).join("\n"), toolUses: [] }));
  on("session.messages", (_: any, e: any) => ({ value: e?.as === "api" ? api : plain() }) as any);
  on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  on("session.compact", () => ({ messages: [{ role: "user" as const, text: "Summary.", toolUses: [] }] }));
  const turn = () => $.turn.complete({ answer: "Done.", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
  const enter = async (text: string, kind = "composer"): Promise<string[]> => ((await $.prompt.submit({ text, origin: { kind } } as any)) as any).context ?? [];

  await turn();
  expect(await enter("q1: Test first")).toContain(owedLine([deepen, readback]));
  expect(await enter("go on", "peer")).toEqual([]);
  api = [...api, loads("deepen")];
  await turn();
  expect(await enter("next")).toContain(owedLine([readback]));
  const { messages } = await $.session.compact({ trigger: "manual", messages: plain() as any });
  expect(latestCard(messages as any).steps).toEqual([readback]);
  api = [...api, loads("readback")];
  await turn();
  expect((await enter("thanks")).filter((c) => c.startsWith("The card still owes"))).toEqual([]);
});

// Asks the user sent on 2026-12-05, as they typed them.
describe("asks", () => {
  const PHONE = "is the phone test ready?";
  const LAND = "did you land?";
  const TRY = "is try 3 ready yet?";
  const LONG = "continue, fix it and file the issue\nI'm just confused about the roundup rail listings I though they will be under the pre defined hum mode extension";
  const asksList = (asks: Ask[]) => said(["On it.", "", "Asks", ...askLines(asks)].join("\n"));

  test("an ask needs the user's words, kept on one line and cut at 120 characters; where and proof are words, null none", () => {
    expect(cleanCard({ asks: [{ said: LONG, where: "working on it" }, { said: PHONE, where: " " }, { said: LAND, where: null, proof: null }, { where: "with #12" }, { said: TRY, proof: 12 }, { said: "" }] }).asks).toEqual([
      { said: "continue, fix it and file the issue I'm just confused about the roundup rail listings I though they will be under the p…", where: "working on it" },
      { said: PHONE },
      { said: LAND },
    ]);
  });

  test("the newest Asks list is read whole, done and blocked ones too; an empty one clears it", () => {
    const list = [{ said: PHONE, where: "working on it" }, { said: LAND, proof: "#170" }, { said: TRY, where: "yours: open the app", blocked: true }];
    expect(latestCard([asksList([{ said: TRY }]), asksList(list)]).asks).toEqual(list);
    expect(latestCard([asksList(list), asksList([])]).asks).toEqual([]);
  });

  test("asks an older hunch left in a hidden card are read until a newer Asks list", () => {
    const old = said(block(JSON.stringify({ asks: [{ said: LAND }] })));
    expect(latestCard([old]).asks).toEqual([{ said: LAND }]);
    expect(latestCard([old, asksList([{ said: LAND, proof: "#170" }])]).asks).toEqual([{ said: LAND, proof: "#170" }]);
  });

  test("a compaction's card carries the asks as they stood", () => {
    const asks = [{ said: PHONE, where: "working" }, { said: LAND, proof: "#170" }, { said: TRY, where: "yours: open the app", blocked: true }];
    expect(latestCard([said(replayCard({ facts: ["f"], asks })!)])).toEqual({ facts: ["f"], asks });
    expect(replayRows(replayCard({ asks })!).length).toBeGreaterThan(0);
  });

  test("a question inside the Asks list is not one the reply asks", () => {
    const list = asksList([{ said: PHONE }]).text.replace("On it.", "Which phone?");
    expect(proseQuestions(`${list}\n2. ◐ who lands it — is it you?`, [])).toEqual(["Which phone?"]);
  });

  test("an Asks heading inside a code fence is the reply's own text", () => {
    const fenced = "It prints:\n```\nAsks\n1. ◐ x — working\n```";
    expect(splitAsks(fenced)).toEqual({ body: fenced, asks: "" });
  });

  test("a session of no card skill carries the asks rule on its first prompt, and again after a compaction drops it; never on a peer's prompt or in a session nobody sees", async ($, on) => {
    mock.store(on);
    let surfaces: RenderSurface[] = ["terminal"];
    let api: unknown[] = [];
    on("session.id", () => ({ value: "s1" }));
    on("session.cwd", () => ({ value: "/p" }));
    on("session.surfaces", () => ({ value: surfaces }));
    on("env.get", () => ({ value: undefined }));
    on("session.messages", (_: any, e: any) => ({ value: e?.as === "api" ? api : [] }) as any);
    on("ui.invalidate", () => ({ value: undefined }));
    on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
    const enter = async (text: string, kind = "composer") => ((await $.prompt.submit({ text, origin: { kind } } as any)) as any).context ?? [];
    expect(await enter(PHONE)).toEqual([ASKS_RULE]);
    expect(await enter(PHONE, "peer")).toEqual([]);
    api = [{ role: "user", content: [{ type: "text", text: `${PHONE}\n\n${ASKS_RULE}` }] }];
    expect(await enter(LAND)).toEqual([]);
    api = [{ role: "user", content: [{ type: "text", text: "Summary." }] }];
    expect(await enter(LAND)).toEqual([ASKS_RULE]);
    api = [];
    surfaces = [];
    expect(await enter(LAND)).toEqual([]);
  });

  test("an ask open when `/clear` or a resume replaces a session is named to Claude in its successor until its Asks list gives the proof", async ($, on) => {
    const store = cappedStore(on, 8 * MiB);
    let id = "s1";
    let messages = [asksList([{ said: TRY, where: "with #12" }, { said: LAND, proof: "#170" }])];
    let api: unknown[] = [];
    on("session.id", () => ({ value: id }));
    on("session.cwd", () => ({ value: "/p" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.usage", () => NO_MEMORY);
    on("session.messages", (_: any, e: any) => ({ value: e?.as === "api" ? api : messages }) as any);
    on("ui.invalidate", () => ({ value: undefined }));
    on("command.register", (_, e) => ({ value: { command: e.name } }));
    on("turn.complete", (_, e) => ({ text: e.answer }));
    on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
    const clock = mock.clock(on);
    const turn = async () => {
      await $.turn.complete({ answer: "ok", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" });
      await clock.settle();
    };
    const enter = async (text: string) => ((await $.prompt.submit({ text, origin: { kind: "composer" } } as any)) as any).context ?? [];
    await turn();
    expect(store.get(ASKS_KEY)).toEqual([{ sid: "s1", asks: [{ said: TRY, where: "with #12" }] }]);
    id = "s2";
    messages = [];
    const named = carriedLine([{ said: TRY, where: "with #12" }]);
    expect(await enter("go on")).toEqual([ASKS_RULE, named]);
    api = [{ role: "user", content: [{ type: "text", text: `go on\n\n${ASKS_RULE}\n${named}` }] }];
    expect(await enter("next")).toEqual([]);
    messages = [asksList([{ said: TRY, proof: "#12" }])];
    await turn();
    expect(store.get(ASKS_KEY)).toEqual([]);
    api = [];
    expect(await enter("thanks")).toEqual([ASKS_RULE]);
  });

  test("a session in the same folder as another's open asks is told none of them", async ($, on) => {
    // What another process's session A kept: this process serves only B.
    const store = cappedStore(on, 8 * MiB, [[ASKS_KEY, [{ sid: "A", cwd: "/p", asks: [{ said: TRY }] }]]]);
    on("session.id", () => ({ value: "B" }));
    on("session.cwd", () => ({ value: "/p" }));
    on("session.surfaces", () => ({ value: ["terminal"] }));
    on("env.get", () => ({ value: undefined }));
    on("session.messages", () => ({ value: [] }) as any);
    on("ui.invalidate", () => ({ value: undefined }));
    on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
    const context = ((await $.prompt.submit({ text: "go on", origin: { kind: "composer" } } as any)) as any).context;
    expect(context).toEqual([ASKS_RULE]);
    expect(store.get(ASKS_KEY)).toEqual([{ sid: "A", cwd: "/p", asks: [{ said: TRY }] }]);
  });
});

test("/cards with no pane to bring back says nothing", async ($, on) => {
  mock.store(on);
  const toasts: unknown[] = [];
  on("ui.toast", (_, e) => (toasts.push(e), { value: undefined }));
  await $.command.run({ command: "cards", args: "" } as any);
  expect(toasts).toEqual([]);
});

test("when tend cannot run, a prompt enters unchanged, and the reason shows once", async ($, on) => {
  const toasts: string[] = [];
  on("ui.toast", (_, e) => (toasts.push(e.text), { value: undefined }));
  on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
  for (let i = 0; i < 2; i++)
    expect(
      await $.prompt.submit({ text: "hello", origin: { kind: "composer" } } as any),
    ).toEqual({ text: "hello", context: undefined } as any);
  expect(toasts).toEqual(["hunch hook: no implementation for env.get"]);
});

test("an SDK session's prompt gets nothing from tend unless MOO_HOOKS_IN_SDK=1", async ($, on) => {
  mock.store(on);
  let env: Record<string, string | undefined> = {
    CLAUDE_CODE_ENTRYPOINT: "sdk-ts",
  };
  on("env.get", (_, e) => ({ value: env[e.name] }));
  on("session.id", () => ({ value: "s-sdk" }));
  on("session.cwd", () => ({ value: "/p" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("session.messages", () => ({ value: [] }) as any);
  on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
  const enter = async (kind = "composer") =>
    ((await $.prompt.submit({ text: "hello", origin: { kind } } as any)) as any)
      .context ?? [];
  expect(await enter("composer")).toEqual([]);
  env = {};
  expect(await enter("sdk")).toEqual([]);
  env = { CLAUDE_CODE_ENTRYPOINT: "sdk-ts", MOO_HOOKS_IN_SDK: "1" };
  expect(await enter("composer")).toEqual([ASKS_RULE]);
});
