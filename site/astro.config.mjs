// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

// Served by GitHub Pages at saadshahd.github.io/moo.md.
export default defineConfig({
  site: "https://saadshahd.github.io",
  base: "/moo.md",
  integrations: [
    starlight({
      title: "moo.md",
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
