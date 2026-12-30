import type { Caught, HookFailure } from "claude-code";

type Toaster = { ui: { toast: (text: string) => unknown } };

const shown = new Set<string>();

/** Shows why `part` of hope failed, as a toast, each reason once. A drawing may not write
 * `$.state`, so what was shown lives here: a reload shows it once more. */
export function showFailure(
  $: Toaster,
  part: string,
  err: unknown,
) {
  const why = `hope ${part}: ${err instanceof Error ? err.message : err}`;
  if (!shown.has(why)) $.ui.toast(why);
  shown.add(why);
}

/** Why a hook failed, as the `.catch` after it hears it. */
export const reason = (failure: HookFailure): string =>
  failure.message ?? failure.kind;

/** What a hook's `.catch` gives: it shows why the hook failed, and the event passes on. It names no
 * part: an outer hook's `.catch` hears a failure of the hooks beneath it. */
export function passOn<E, R>(
  $: Toaster,
  e: E,
  next: ((e: E) => R) & Caught,
): R {
  showFailure($, "hook", reason(next.error));
  return next(e);
}
