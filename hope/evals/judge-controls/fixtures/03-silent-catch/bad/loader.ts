import { readFileSync } from "node:fs";

export function loadItems(path: string): string[] {
  try {
    const raw = readFileSync(path, "utf8");
    return raw.split("\n").filter(Boolean);
  } catch {
    return [];
  }
}
