import { describe, expect, test } from "claude-code/testing";
import {
  columnsOf,
  register,
  withoutSketches,
  withSketches,
} from "./sketch.ts";

const fenced = (words: string, ...lines: string[]) =>
  [words, "```", ...lines, "```"].join("\n");

const ask = (...descriptions: string[]) => ({
  question: "Which?",
  multiSelect: true,
  options: descriptions.map((description, i) => ({
    label: "AB".charAt(i),
    description,
  })),
});

const words = (q: ReturnType<typeof ask>) =>
  q.options.map((o) => o.description);

describe("columnsOf", () => {
  for (const [text, columns] of [
    ["", 0],
    ["┌─ab─┐", 6],
    ["日本", 4],
    ["ｶﾅ", 2],
    ["e\u{301}", 1],
    ["👨‍👩‍👧", 2],
    ["✔️", 2],
    ["✓", 1],
  ] as const)
    test(`${text || "nothing"} takes ${columns}`, () =>
      expect(columnsOf(text)).toBe(columns));
});

describe("withSketches", () => {
  test("puts the sketches side by side under the question, padded by terminal columns", () => {
    const q = withSketches(
      ask(fenced("first", "日本", "x"), fenced("second", "[b]")),
      80,
    );
    expect(q).toEqual({
      ...ask("first", "second"),
      question: "Which?\n\nA      B\n日本   [b]\nx",
    });
  });

  test("stacks them where the row and its gutter do not fit", () => {
    const q = ask(fenced("first", "12345"), fenced("second", "12345"));
    expect(withSketches(q, 17).question).toBe(
      "Which?\n\nA       B\n12345   12345",
    );
    expect(withSketches(q, 16).question).toBe("Which?\n\nA\n12345\nB\n12345");
  });

  test("draws only the options that carry a sketch", () => {
    const q = withSketches(ask("first", fenced("second", "[b]")), 80);
    expect(q.question).toBe("Which?\n\nB\n[b]");
    expect(words(q)).toEqual(["first", "second"]);
  });

  test("leaves a question with no sketch as asked", () => {
    const q = ask("first", "uses `x`, not ```y```");
    expect(withSketches(q, 80)).toEqual(q);
  });

  test("an empty fence draws nothing", () => {
    expect(withSketches(ask(fenced("first")), 80)).toEqual(ask("first"));
  });

  test("a fence never closed runs to the end of the description", () => {
    const q = withSketches(ask("first\n```text\n  [a]\n  [b]\n"), 80);
    expect(q.question).toBe("Which?\n\nA\n  [a]\n  [b]");
    expect(words(q)).toEqual(["first"]);
  });
});

test("withoutSketches keeps the words around a fence", () => {
  const q = withoutSketches(ask(`${fenced("before", "[a]")}\nafter`));
  expect(words(q)).toEqual(["before after"]);
});

describe("the question dialog", () => {
  function dialog() {
    const hooks: ((...a: any[]) => any)[] = [];
    const toasts: string[] = [];
    register(((...args: any[]) => hooks.push(args.at(-1))) as any, {} as any);
    const $ = { ui: { toast: (text: string) => toasts.push(text) } };
    const draw = (e: object) =>
      hooks[0]!($, e, async (drawn: unknown) => drawn);
    return { draw, toasts };
  }
  const questions = [ask(fenced("first", "[a]"))];

  test("draws sketches on the terminal, and drops them on every other surface", async () => {
    const { draw } = dialog();
    const drawnOn = async (surface: string) =>
      (await draw({ surface, viewport: { columns: 80 }, props: { questions } }))
        .props.questions;
    expect(await drawnOn("terminal")).toEqual([
      { ...ask("first"), question: "Which?\n\nA\n[a]" },
    ]);
    for (const surface of ["desktop", "vscode", "mobile"])
      expect(await drawnOn(surface)).toEqual([ask("first")]);
  });

  test("a failure passes the question on unchanged and shows once", async () => {
    const { draw, toasts } = dialog();
    const e = { surface: "terminal", props: { questions: [{}] } };
    expect(await draw(e)).toBe(e);
    expect(await draw(e)).toBe(e);
    expect(toasts.length).toBe(1);
    expect(toasts[0]).toStartWith("hope sketch: ");
  });
});
