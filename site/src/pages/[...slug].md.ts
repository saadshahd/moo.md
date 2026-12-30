import mdxServer from "@astrojs/mdx/server.js";
import type { APIRoute, GetStaticPaths } from "astro";
import { experimental_AstroContainer } from "astro/container";
import { getCollection, render, type CollectionEntry } from "astro:content";
import type { RootContent } from "hast";
import { matches } from "hast-util-select";
import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { remove } from "unist-util-remove";

export const prerender = true;

const STRIP_SELECTORS = [
  "aside.ref-sidebar",
  "button[data-copy]",
  "button[data-copy-cmd]",
  ".sl-anchor-link",
];

const container = await experimental_AstroContainer.create({
  renderers: [{ name: "astro:jsx", ssr: mdxServer }],
});

const htmlToMarkdown = unified()
  .use(rehypeParse, { fragment: true })
  .use(function stripUiChrome() {
    return (tree) => {
      remove(tree, (node) => {
        if (node.type === "comment") return true;
        const content = node as RootContent;
        return STRIP_SELECTORS.some((selector) => matches(selector, content));
      });
    };
  })
  .use(rehypeRemark)
  .use(remarkGfm)
  .use(remarkStringify);

function entrySlug(id: string): string {
  const normalized = id.replace(/\/index$/, "");
  return normalized === "" ? "index" : normalized;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const docs = await getCollection(
    "docs",
    (entry) => entry.id !== "404" && !entry.data.draft,
  );
  return docs.map((entry) => ({
    params: { slug: entrySlug(entry.id) },
    props: { entry },
  }));
};

export const GET: APIRoute = async (context) => {
  const { entry } = context.props as { entry: CollectionEntry<"docs"> };
  const { Content } = await render(entry);
  const html = await container.renderToString(Content, context);
  const body = String(await htmlToMarkdown.process(html)).trim();

  const title = entry.data.hero?.title || entry.data.title;
  const description = entry.data.hero?.tagline || entry.data.description;
  const segments = [`# ${title}`];
  if (description) segments.push(`> ${description}`);
  if (body) segments.push(body);

  return new Response(`${segments.join("\n\n")}\n`, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
