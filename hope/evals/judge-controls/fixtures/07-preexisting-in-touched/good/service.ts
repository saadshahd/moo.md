import { formatEvent } from "./helper.ts";

export function startService(name: string, log: (msg: string) => void): void {
  log(formatEvent(name, "started"));
}
