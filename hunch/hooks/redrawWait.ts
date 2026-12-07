import type { Args, PluginOptions } from "claude-code";
import type { Redraw } from "../hunch.d.ts";
import { isTextKind, TEXT_RULES, type TextKind } from "./textKinds.ts";

/* How long a redraw may take and whether it runs: the plugin's options give each session its
 * start, and `/redraw` changes this session's own. */

const REDRAW = { plugin: "hunch", key: "redraw" } as const;

export type Wait = { off: boolean; maxMs: number; kinds: Record<TextKind, boolean> };

const KINDS = Object.keys(TEXT_RULES) as TextKind[];

/** This session's redraw settings: its own where `/redraw` set one, else the plugin's option. */
export async function redrawWait(
  $: any,
  options: PluginOptions,
): Promise<Wait> {
  const { value } = await $.state.get(REDRAW);
  const set = value as Redraw | undefined;
  const defaultOff = String(options.redrawOffKinds ?? "").split(/\s+/);
  return {
    kinds: Object.fromEntries(
      KINDS.map((k) => [k, set?.kinds?.[k] ?? !defaultOff.includes(k)]),
    ) as Record<TextKind, boolean>,
    off: set?.off ?? Boolean(options.redrawOff),
    maxMs: (set?.maxWaitSec ?? Number(options.redrawMaxWaitSec)) * 1000,
  };
}

const LATE = Symbol("late");

/** What `work` gives, or undefined once `maxMs` has passed: `live` then reads false, so work that
 * finds it false leaves the text as written. */
export async function within<T>(
  $: any,
  maxMs: number,
  work: (live: () => boolean) => Promise<T>,
): Promise<T | undefined> {
  let live = true;
  const job = work(() => live);
  const late = $.clock.sleep(maxMs).then(() => LATE);
  const first = await Promise.race([job, late]);
  if (first !== LATE) return first as T;
  live = false;
  job.catch(() => {});
  return undefined;
}

/** What `/redraw <args>` sets: `off` or `on` for every text or for one kind, or a longest wait in seconds; undefined for any other words. */
export function redrawChange(args: string): Redraw | undefined {
  const [word, kind, ...rest] = args.trim().split(/\s+/);
  if ((word === "off" || word === "on") && !rest.length) {
    if (kind === undefined) return { off: word === "off" };
    return isTextKind(kind) ? { kinds: { [kind]: word === "on" } } : undefined;
  }
  return !kind && /^[1-9]\d*$/.test(word ?? "") ? { maxWaitSec: Number(word) } : undefined;
}

export async function redrawSessionStart($: any) {
  await $.command.register({
    name: "redraw",
    description: "Set this session's redraw: on or off, for every text or one kind, or its longest wait in seconds",
    immediate: true,
  });
}

/** `/redraw`: sets this session's redraw, or tells what it is. */
export async function redrawCommand(
  $: any,
  e: Args<"command.run">,
  options: PluginOptions,
) {
  const change = redrawChange(e.args);
  if (e.args.trim() && !change) {
    $.ui.toast(`/redraw takes on or off, alone or with ${KINDS.join(", ")}, or a number of seconds`);
    return {};
  }
  if (change) {
    const { value } = await $.state.get(REDRAW);
    await $.state.set(REDRAW, {
      ...(value as Redraw | undefined),
      ...change,
      kinds: { ...(value as Redraw | undefined)?.kinds, ...change.kinds },
    });
  }
  const { off, maxMs, kinds } = await redrawWait($, options);
  const on = KINDS.filter((k) => kinds[k]).join(", ") || "no kind";
  $.ui.toast(off ? "redraw is off" : `redraw runs on ${on}, waits at most ${maxMs / 1000} s`);
  return {};
}
