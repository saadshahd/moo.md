/** The other texts an agent writes for a person, each cut under its own rule: wording only, every point the
 * reader acts on kept, the text's own mood kept. The value says what the reader does with that kind. */
export const TEXT_RULES = {
  pad: "a Pad the reader opens to learn what was found or settled",
  todo: "a to-do: what is still to do, which stays a to-do and never becomes a claim that it is done",
  doc: "a doc: the rules, tests and conditions that decide what a reader does",
  commit: "a commit message: what changed and why",
  issue: "an Issue or PR text: what is asked, what was found and what the reader must do",
} as const;
export type TextKind = keyof typeof TEXT_RULES;
export const isTextKind = (form: string): form is TextKind => form in TEXT_RULES;
