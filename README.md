# johnkhigginson.com

My personal site. Astro builds it to static HTML, and Cloudflare Workers serves it as static assets, so there's no server code and no request cost.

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

## Resume

`src/data/resume.ts` is the single source for both `/resume` and `public/resume.pdf`. After editing it:

```sh
npm run build
npx wrangler dev --port 8787   # leave running
npm run resume:pdf             # prints /resume to public/resume.pdf with headless Chrome
```

## Design

Palette, type and stripe motif match the earlier Umbraco site: cream `#f2eadb`, ink `#1e2a38`, rust, orange, gold, yellow and teal stripes, and TASA Orbiter (SIL OFL 1.1, license in `public/fonts/`) for all text. The word "AI" gets a little letter-spacing so TASA's capital I doesn't read as a lowercase l.
