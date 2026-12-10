// The band's and the pane's items, drawn with the surface's own elements: a chip or a line is a
// Button, so the terminal, the desktop and a cloud session's page each press it their own way.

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

const pressable = (i: Item) => i.kind === "chip" || i.kind === "line";

/** The band's rows, each a line: `press` runs a pressed item's act; without it nothing takes a press. */
export function drawBand(b: Band, els: any, press?: (id: string) => unknown) {
  const { Box, Text, Button } = els;
  const width = Math.max(0, ...b.body.flat().filter((i) => i.column).map((i) => i.label.length));
  const draw = (i: Item) => {
    // A chip takes the theme's accent colour, so it reads as a control without brackets; the
    // open one is bold.
    const text = (
      <Text
        bold={i.kind === "title" || !!i.open || !!i.strong}
        dimColor={i.kind === "note"}
        color={i.kind === "chip" ? "suggestion" : undefined}
      >
        {i.label}
      </Text>
    );
    if (press && pressable(i))
      return (
        <Button key={i.id} label={i.label} plain onPress={() => press(i.id)}>
          {text}
        </Button>
      );
    return (
      <Box key={i.id} {...(i.column ? { width, flexShrink: 0 } : { flexShrink: 1 })}>
        {text}
      </Box>
    );
  };
  const row = (items: Item[], key: string) => (
    <Box key={key} flexDirection="row" columnGap={2} marginLeft={items[0]?.indent ?? 0}>
      {items.length ? items.map(draw) : <Text> </Text>}
    </Box>
  );
  return (
    <Box flexDirection="column">
      {b.chips.length ? row(b.chips, "chips") : null}
      {b.body.map((r, y) => row(r, `r${y}`))}
    </Box>
  );
}
