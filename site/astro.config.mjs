// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightLlmsTxt from "starlight-llms-txt";
import { PAGE_FURNITURE } from "./src/lib/page-furniture";

const OG_IMAGE = "https://saadshahd.github.io/moo.md/og-image.jpg";

// Served by GitHub Pages at saadshahd.github.io/moo.md.
export default defineConfig({
  site: "https://saadshahd.github.io",
  base: "/moo.md",
  integrations: [
    starlight({
      title: "moo.md",
      head: [
        { tag: "meta", attrs: { property: "og:image", content: OG_IMAGE } },
        { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
        { tag: "meta", attrs: { name: "twitter:image", content: OG_IMAGE } },
      ],
      plugins: [
        starlightLlmsTxt({
          description:
            "mind on outcome. A marketplace of composable skills that sits above coding, writing, thinking, and music.",
          exclude: ["404"],
          customSelectors: { all: PAGE_FURNITURE },
        }),
      ],
      components: {
        // One top bar in place of Starlight's header and sidebar; it holds
        // the site's menus, search and GitHub link.
        Header: "./src/components/TopBar.astro",
        PageTitle: "./src/components/PageTitle.astro",
        // Dark by default; reads the site's own saved choice before first paint.
        ThemeProvider: "./src/components/ThemeProvider.astro",
        Footer: "./src/components/Footer.astro",
      },
      customCss: [
        "@fontsource-variable/inter",
        "@fontsource-variable/jetbrains-mono",
        "./src/styles/identity.css",
        "./src/styles/chrome.css",
      ],
      routeMiddleware: "./src/routeData.ts",
      // No Previous/Next cards: each page stands alone, and a demo page fits
      // the screen without scrolling.
      pagination: false,
    }),
  ],
});
