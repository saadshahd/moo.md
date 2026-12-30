import { readFileSync } from "node:fs";

export type LoadResult =
  | { ok: true; items: string[] }
  | { ok: false; error: string };

export function loadItems(path: string): LoadResult {
  try {
    const raw = readFileSync(path, "utf8");
    return { ok: true, items: raw.split("\n").filter(Boolean) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
