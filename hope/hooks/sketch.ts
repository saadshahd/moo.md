import type { Register } from "claude-code";

/** Draws each option's sketch inside its question. An option carries its sketch as a fenced block in
 * its description, where the terminal runs the lines together. Only what is drawn changes: the
 * answer keeps the question and the labels Claude wrote. */

type Option = { label: string; description: string };
type Question = { question: string; options: Option[] };
type Sketch = { label: string; lines: string[] };

/** A fenced block, or one never closed, which runs to the end of the text. */
const FENCE = /\s*```[^\n`]*\n([\s\S]*?)\s*(?:```\s*|$)/g;
/** What the dialog puts before each line of a question that has more than one. */
const GUTTER = "  │ ";
const GAP = "   ";
/** The characters a terminal draws two columns wide: East Asian wide and fullwidth, and emoji. */
const WIDE =
  /^[\u{1100}-\u{115f}\u{2e80}-\u{303e}\u{3041}-\u{a4cf}\u{ac00}-\u{d7a3}\u{f900}-\u{faff}\u{fe30}-\u{fe6f}\u{ff01}-\u{ff60}\u{ffe0}-\u{ffe6}\u{20000}-\u{3fffd}\p{Emoji_Presentation}]|\u{fe0f}/u;

// ---- pure ----

const characters = new Intl.Segmenter();

/** How many terminal columns `text` takes. */
export const columnsOf = (text: string): number =>
  [...characters.segment(text)].reduce(
    (sum, { segment }) => sum + (WIDE.test(segment) ? 2 : 1),
    0,
  );

const widest = (lines: string[]): number =>
  Math.max(0, ...lines.map(columnsOf));

const sketchOf = ({ label, description }: Option): Sketch => ({
  label,
  lines: [...description.matchAll(FENCE)]
    .flatMap(([, body = ""]) => body.replaceAll("\t", "  ").split("\n"))
    .map((line) => line.trimEnd()),
});

const hasLines = ({ lines }: Sketch): boolean => lines.some(Boolean);

const sideBySide = (sketches: Sketch[]): string[] => {
  const blocks = sketches.map(({ label, lines }) => [label, ...lines]);
  const height = Math.max(...blocks.map((block) => block.length));
  return Array.from({ length: height }, (_, row) =>
    blocks
      .map((block) => {
        const line = block[row] ?? "";
        return line + " ".repeat(widest(block) - columnsOf(line));
      })
      .join(GAP)
      .trimEnd(),
  );
};

const stacked = (sketches: Sketch[]): string[] =>
  sketches.flatMap(({ label, lines }) => [label, ...lines]);

/** The question with no fenced block left in its options' descriptions. */
export const withoutSketches = <Q extends Question>(question: Q): Q => ({
  ...question,
  options: question.options.map((option) => ({
    ...option,
    description: option.description.replace(FENCE, " ").trim(),
  })),
});

/** The question with its options' sketches under its text, each below its option's label: side by
 * side where `columns` holds them, else one under another. */
export const withSketches = <Q extends Question>(
  question: Q,
  columns: number,
): Q => {
  const sketches = question.options.map(sketchOf).filter(hasLines);
  const plain = withoutSketches(question);
  if (sketches.length === 0) return plain;
  const row = sideBySide(sketches);
  const isFitting = widest(row) + columnsOf(GUTTER) <= columns;
  const drawn = isFitting ? row : stacked(sketches);
  return { ...plain, question: [question.question, "", ...drawn].join("\n") };
};

// ---- hooks ----

export const register: Register = (on) => {
  /* A drawing may not write `$.state`, so what was shown lives here: a reload shows it once more. */
  const shown = new Set<string>();

  on("ui.render", { component: "AskUserQuestion" }, async ($, e, next) => {
    const draw = (question: Question) =>
      e.surface === "terminal"
        ? withSketches(question, e.viewport?.columns ?? 0)
        : withoutSketches(question);
    try {
      const questions = (e.props.questions as Question[]).map(draw);
      e = { ...e, props: { ...e.props, questions } };
    } catch (err: any) {
      const why = `hope sketch: ${err?.message ?? err}`;
      if (!shown.has(why)) $.ui.toast(why);
      shown.add(why);
    }
    return next(e);
  });
};
