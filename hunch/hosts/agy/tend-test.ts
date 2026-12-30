import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import {
  ASKS_RULE,
  LIST_CARD_FORMAT,
  latestListCard,
  openAsks,
  parseListCard,
} from "../core/tend.ts";
import type { Input } from "./io.ts";
import { after, before } from "./tend.ts";

const dirs: string[] = [];
async function makeDir() {
  const d = await mkdtemp(join(tmpdir(), "hunch-tend-"));
  dirs.push(d);
  return d;
}
afterEach(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));

describe("tend agy hooks", () => {
  it("adds asks rule, card format when card exists, and records card on Stop", async () => {
    const dir = await makeDir();
    const transcript = join(dir, "transcript.jsonl");
    await writeFile(transcript, "");
    process.env.PLUGIN_DATA = join(dir, "data");

    const input: Input = {
      conversationId: "c1",
      rootConversationId: "c1",
      cwd: dir,
      hookEventName: "PreInvocation",
      invocationNum: 0,
      lastUserInput: "hello",
      transcriptPath: transcript,
      workspacePaths: [dir],
    };

    const first = await before(input);
    assert.deepEqual(first, [ASKS_RULE]);

    await writeFile(
      transcript,
      JSON.stringify({
        type: "PLANNER_RESPONSE",
        content: "Done.\nCarried\n1. one\nNext skills\n- shape — next",
      }) + "\n",
    );
    await after({ ...input, hookEventName: "Stop" });

    const second = await before(input);
    assert.ok(second.some((t) => t.includes(LIST_CARD_FORMAT)));
    assert.ok(second.some((t) => t.includes("/shape (next)")));
    delete process.env.PLUGIN_DATA;
  });

  it("ignores SYSTEM_MESSAGE carrying LIST_CARD_FORMAT and reads only PLANNER_RESPONSE", async () => {
    const dir = await makeDir();
    const transcript = join(dir, "transcript.jsonl");
    process.env.PLUGIN_DATA = join(dir, "data");
    const input: Input = {
      conversationId: "c2",
      rootConversationId: "c2",
      cwd: dir,
      hookEventName: "Stop",
      invocationNum: 0,
      lastUserInput: "hello",
      transcriptPath: transcript,
      workspacePaths: [dir],
    };
    await writeFile(
      transcript,
      [
        JSON.stringify({ type: "SYSTEM_MESSAGE", content: LIST_CARD_FORMAT }),
        JSON.stringify({
          type: "PLANNER_RESPONSE",
          content: "OK.\nCarried\n1. Real fact\nOpen\nq1. Real question? — yes / no",
        }),
      ].join("\n") + "\n",
    );
    await after(input);
    const saved = JSON.parse(
      await readFile(join(dir, "data", "c2", "tend.json"), "utf8"),
    );
    assert.deepEqual(saved.card, {
      facts: ["Real fact"],
      questions: [{ q: "Real question?", options: ["yes", "no"] }],
    });
    delete process.env.PLUGIN_DATA;
  });
});

describe("parseListCard & latestListCard", () => {
  it("returns empty object for a reply with no list", () => {
    assert.deepEqual(parseListCard("Just a normal reply.\nNothing here."), {});
  });

  it("parses asks with done, working, and blocked symbols", () => {
    const card = parseListCard(
      [
        "Working on it.",
        "Asks",
        "1. ◐ Sync agy hooks — #9333",
        "2. ! Cut agy prompts — yours: run installer",
        "3. ✓ Allow URL reads — #9332",
        "4. ✓ Missing proof stays open",
      ].join("\n"),
    );
    assert.deepEqual(card, {
      asks: [
        { said: "Sync agy hooks", where: "#9333" },
        {
          said: "Cut agy prompts",
          where: "yours: run installer",
          blocked: true,
        },
        { said: "Allow URL reads", proof: "#9332" },
        { said: "Missing proof stays open" },
      ],
    });
    assert.deepEqual(
      openAsks(card.asks).map((a) => a.said),
      ["Sync agy hooks", "Cut agy prompts", "Missing proof stays open"],
    );
  });

  it("parses bare symbol asks and legacy bullet proof syntax", () => {
    const card = parseListCard(
      [
        "Asks",
        "◐ update readme — working",
        "✓ check ci — #4",
        "- old form — with #5 (proof: https://example.com)",
      ].join("\n"),
    );
    assert.deepEqual(card, {
      asks: [
        { said: "update readme", where: "working" },
        { said: "check ci", proof: "#4" },
        { said: "old form", where: "with #5", proof: "https://example.com" },
      ],
    });
  });

  it("parses Carried, Open, Draft, and Next skills", () => {
    const card = parseListCard(
      [
        "Carried",
        "1. README tells the marketplace story first",
        "2. One meta-layer illustration (not two)",
        "Open",
        "q1. Story before install? — yes / no",
        "Next skills",
        "1. /shape — next",
        "Draft: docs/plan.md",
      ].join("\n"),
    );
    assert.deepEqual(card, {
      facts: [
        "README tells the marketplace story first",
        "One meta-layer illustration (not two)",
      ],
      questions: [{ q: "Story before install?", options: ["yes", "no"] }],
      draft: "docs/plan.md",
      steps: [{ skill: "shape", when: "next" }],
    });
  });

  it("clears a section when its heading is empty or Draft: is alone", () => {
    const card = latestListCard([
      {
        role: "assistant",
        text: "Carried\n1. old fact\nDraft: docs/old.md\nOpen\nq1. Keep? — yes / no",
      },
      {
        role: "assistant",
        text: "Carried\nDraft:\nOpen\nq2. New? — a / b",
      },
    ]);
    assert.deepEqual(card, {
      facts: [],
      draft: "",
      questions: [{ q: "New?", options: ["a", "b"] }],
    });
  });
});
