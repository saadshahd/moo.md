export const holds = (texts: readonly string[], text: string): boolean =>
  texts.some((t) => t.includes(text));
