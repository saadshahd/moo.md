const shown = new Set<string>();

/** Shows why `part` of hope failed, as a toast, each reason once. A drawing may not write
 * `$.state`, so what was shown lives here: a reload shows it once more. */
export function showFailure(
  $: { ui: { toast: (text: string) => unknown } },
  part: string,
  err: unknown,
) {
  const why = `hope ${part}: ${err instanceof Error ? err.message : err}`;
  if (!shown.has(why)) $.ui.toast(why);
  shown.add(why);
}
