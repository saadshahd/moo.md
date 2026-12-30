import type { Caught, HookFailure } from "claude-code";

type Toaster = { ui: { toast: (text: string) => unknown } };

const shown = new Set<string>();

/** Shows why `part` of hunch failed, as a toast, each reason once: a step may fail at every turn. */
export function showFailure($: Toaster, part: string, err: unknown) {
  const why = `${part}: ${err instanceof Error ? err.message : String(err)}`;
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
  showFailure($, "hunch hook", reason(next.error));
  return next(e);
}
