/** The band's and the pane's items, apart from how a surface draws them. */
export type Item = {
  id: string;
  label: string;
  kind: "chip" | "line" | "note" | "title";
  /** Its card or pane is showing. */
  open?: true;
  /** It sits this far past where it would start: an answer under its question. */
  indent?: number;
  /** One of a row's leading columns: each takes the width of the widest one in its place across
   * the card, so the rows read as a table. */
  column?: true;
  /** What the reader acts on, set bold among quieter text. */
  strong?: true;
};
/** The chips, then the card under them. */
export type Band = { chips: Item[]; body: Item[][] };

/** The pane's width, padding included: its text runs about 72 characters, past which a line is hard to read back. */
export const MEASURE = 76;
