// Opens every external link in a new tab. Runs over the built HTML, so it covers
// templates, Markdown and data-driven links alike, including ones added later.
// Links written by client-side scripts are not seen here; set both attributes there.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// Comments, scripts and styles match first so anything inside them stays as written.
const TOKEN = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<a(?=[\s/>])(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const attribute = (name) => new RegExp(`\\s${name}(?![\\w-])(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+)))?`, "i");
const HREF = attribute("href");
const TARGET = attribute("target");
const REL = attribute("rel");
const value = (match) => match?.[1] ?? match?.[2] ?? match?.[3] ?? "";

function isExternal(href, site) {
  try {
    const url = new URL(href.trim(), site);
    return /^https?:$/.test(url.protocol) && url.hostname !== site.hostname;
  } catch {
    return false;
  }
}

export function openExternalInNewTab(html, site) {
  return html.replace(TOKEN, (tag) => {
    if (!/^<a[\s/>]/i.test(tag) || !isExternal(value(tag.match(HREF)), site)) return tag;
    const rel = new Set(["noopener", "noreferrer", ...value(tag.match(REL)).split(/\s+/).filter(Boolean)]);
    const bare = tag.replace(TARGET, "").replace(REL, "");
    return bare.replace(/\s*\/?>$/, ` target="_blank" rel="${[...rel].join(" ")}">`);
  });
}

export default function externalLinks() {
  let site;
  return {
    name: "external-links",
    hooks: {
      "astro:config:done": ({ config }) => {
        site = new URL(config.site);
      },
      "astro:build:done": async ({ dir }) => {
        const root = fileURLToPath(dir);
        for (const file of await readdir(root, { recursive: true })) {
          if (!file.endsWith(".html")) continue;
          const path = join(root, file);
          const html = await readFile(path, "utf8");
          const out = openExternalInNewTab(html, site);
          if (out !== html) await writeFile(path, out);
        }
      },
    },
  };
}
