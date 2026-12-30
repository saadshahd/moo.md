import { slugify } from "./a.ts";

export function pageUrl(title: string): string {
  return `/posts/${slugify(title)}`;
}
