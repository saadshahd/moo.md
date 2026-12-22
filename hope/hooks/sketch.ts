import type { Register } from "claude-code";

/** Draws each option's sketch inside its question. An option carries its sketch as a fenced block in
 * its description, where the terminal runs the lines together. Only what is drawn changes: the
 * answer keeps the question and the labels Claude wrote. */

/** Asks for the sketches drawn here. Only a harness that draws them is sent it: any other would show
 * the raw fence. */
export const SKETCH_RULE = `When you ask the user to pick, and the options differ in something easier seen than read — a layout, a screen, a file tree, printed output — end each option's description with one fenced block, the only place a sketch shows: the smallest sketch of that option on the user's own case, at most 6 lines of 30 characters. Options that differ by a number, a name, a rule or a fact get words alone.`;

type Option = { description: string };
type Question = { question: string; options: Option[] };
type Sketch = string[];

/** A fenced block, from the first fence in the text to the last. */
const FENCE = /\s*`{3,}[^\n`]*\n([\s\S]*)\n\s*`{3,}\s*/;
/** The columns the dialog keeps beside a question of more than one line: `  │ ` before it, two blank
 * after it. */
const MARGIN = 6;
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

const padded = (line: string, columns: number): string =>
  line + " ".repeat(columns - columnsOf(line));

const clipped = (line: string, columns: number): string => {
  if (columnsOf(line) <= columns) return line;
  const kept = [...characters.segment(line)].filter(
    ({ index, segment }) => columnsOf(line.slice(0, index) + segment) < columns,
  );
  return kept.map(({ segment }) => segment).join("") + "…";
};

/** The sketch behind its answer's number, laid out as the dialog lays out the answer. */
const numbered = (sketch: Sketch, index: number): Sketch => {
  const number = `${index + 1}. `;
  return sketch.map(
    (line, row) => (row === 0 ? number : " ".repeat(number.length)) + line,
  );
};

const grid = (sketches: Sketch[], perRow: number): string[] => {
  const widths = sketches
    .slice(0, perRow)
    .map((_, column) =>
      widest(sketches.filter((_, i) => i % perRow === column).flat()),
    );
  const rowFrom = (start: number): string[] => {
    const row = sketches.slice(start, start + perRow);
    const height = Math.max(...row.map((sketch) => sketch.length));
    return Array.from({ length: height }, (_, y) =>
      row
        .map((sketch, column) => padded(sketch[y] ?? "", widths[column]!))
        .join(GAP)
        .trimEnd(),
    );
  };
  return sketches.flatMap((_, i) =>
    i % perRow === 0 ? [...(i > 0 ? [""] : []), ...rowFrom(i)] : [],
  );
};

/** The question with no fenced block left in its options' descriptions. */
export const withoutSketches = <Q extends Question>(question: Q): Q => ({
  ...question,
  options: question.options.map((option) => ({
    ...option,
    description: option.description.replace(FENCE, " ").trim(),
  })),
});

/** The question with its options' sketches under its text, each behind its answer's number: in the
 * fewest rows `columns` holds, and cut at the edge where even one a row is too wide. */
export const withSketches = <Q extends Question>(
  question: Q,
  columns: number,
): Q => {
  const sketches = question.options.flatMap(({ description }, i) => {
    const sketch = description.match(FENCE)?.[1];
    return sketch === undefined ? [] : [numbered(sketch.split("\n"), i)];
  });
  if (sketches.length === 0) return question;
  const room = columns - MARGIN;
  const drawn =
    sketches
      .map((_, i) => grid(sketches, Math.ceil(sketches.length / (i + 1))))
      .find((lines) => widest(lines) <= room) ??
    grid(sketches, 1).map((line) => clipped(line, room));
  return {
    ...withoutSketches(question),
    question: [question.question, "", ...drawn].join("\n"),
  };
};

// ---- hooks ----

export const register: Register = (on) => {
  /* A drawing may not write `$.state`, so what was shown lives here: a reload shows it once more. */
  const shown = new Set<string>();

  on("ui.render", { component: "AskUserQuestion" }, async ($, e, next) => {
    const draw = (question: Question) =>
      e.surface === "terminal"
        ? withSketches(question, e.viewport?.columns ?? 80)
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
