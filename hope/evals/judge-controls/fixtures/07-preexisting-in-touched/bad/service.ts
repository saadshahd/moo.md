import { formatEvent } from "./helper.ts";

export function startService(name: string, log: (msg: string) => void): void {
  console.log("starting service");
  log(formatEvent(name, "started"));
}
