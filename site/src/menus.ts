import { getCollection } from "astro:content";
import { chainBySlug, chainMoves } from "./data/chains";
import { href } from "./link";

export const CHAINS_LEAD =
  "One command calls a chain of skills, and your own can join it.";

/** Every chain page by title, each with its moves. The top bar's Chains menu
 * and the 404 page show them. */
export const chainItems = async () =>
  (await getCollection("docs", (e) => e.id.startsWith("chains/")))
    .sort((a, b) => a.data.title.localeCompare(b.data.title))
    .map((e) => ({
      href: href(e.id),
      label: e.data.title,
      moves: chainMoves(chainBySlug(e.id.slice("chains/".length))),
    }));
