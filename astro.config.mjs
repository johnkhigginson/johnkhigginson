import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import rehypeAi from "./src/lib/rehype-ai.mjs";

export default defineConfig({
  site: "https://johnkhigginson.com",
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  markdown: { processor: unified({ rehypePlugins: [rehypeAi] }) },
});
