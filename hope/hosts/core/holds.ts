/** Whether any of the texts the model reads holds `text` whole. */
export const holds = (texts: readonly string[], text: string): boolean =>
  texts.some((t) => t.includes(text));
