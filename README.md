# johnkhigginson.com

The personal site of John K Higginson, co-owner and engineering lead at Smartly Done. Astro builds it to static HTML, and Cloudflare Workers serves it as static assets, so there's no server code and no request cost.

## Run it

Needs Node 22 or newer.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # writes dist/
npm run preview   # builds, then serves dist/ through Wrangler
```

## Add a case study

Drop a Markdown file in `src/content/work/`. The frontmatter is checked against the schema in `src/content.config.ts`, and `order` sets its position on the home page. Set `draft: true` to keep it off the site.

## Deploy

Pushes to `main` deploy through Workers Builds. To deploy by hand, run `npm run deploy` after `npx wrangler login`.

## Background page

`src/data/resume.ts` holds the content for `/resume`, shown as "Background". There is no PDF. `/resume.pdf` redirects to `/resume`.

## Design

Palette, type and stripe motif match the earlier Umbraco site: cream `#f2eadb`, ink `#1e2a38`, rust, orange, gold, peach and teal stripes, and TASA Orbiter (SIL OFL 1.1, license in `public/fonts/`) for all text. The word "AI" gets a little letter-spacing so TASA's capital I doesn't read as a lowercase l.
