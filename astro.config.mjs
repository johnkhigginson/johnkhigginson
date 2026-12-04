import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import rehypeAi from "./src/lib/rehype-ai.mjs";

// Pages that set `noindex` in Base.astro must stay out of the sitemap.
const noindexPaths = ["/resume", "/missions", "/missions/edit", "/missions/admin"];

const clean = (page) => {
  const url = new URL(page);
  url.pathname = url.pathname.replace(/\.html$/, "");
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/$/, "");
  return url;
};

export default defineConfig({
  site: "https://johnkhigginson.com",
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  markdown: { processor: unified({ rehypePlugins: [rehypeAi] }) },
  integrations: [
    sitemap({
      filter: (page) => {
        const { pathname } = clean(page);
        return pathname !== "/404" && !noindexPaths.includes(pathname);
      },
      // Match the canonical URLs Base.astro emits: no .html suffix, no trailing slash.
      serialize: (item) => {
        item.url = clean(item.url).href;
        return item;
      },
    }),
  ],
});
