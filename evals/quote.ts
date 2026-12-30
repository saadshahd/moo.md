const plainText = (text: string) =>
  text.replace(/[*`_]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Whether `text` holds the quoted words, whatever the markdown, case and line breaks. */
export const holdsQuote = (text: string, quote: string) =>
  quote.trim() !== "" && plainText(text).includes(plainText(quote));
