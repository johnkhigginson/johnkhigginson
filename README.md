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

## Family missions page

`/missions` is a standalone family page with its own design (airmail stationery, missionary name tags, stamp pins; Fraunces and IBM Plex, self-hosted). It's unlinked on purpose: nothing points to it, it's `noindex`, and it's left out of the sitemap. The page loads its data from `/api/missions` at runtime (`src/missions.ts`), which reads two tabs of a Google Sheet published to the web as CSV. Nothing about the family is in this repo, because the repo is public.

Setup, once:

1. In the sheet, choose File > Share > Publish to web. Publish the `Missionaries` tab as CSV, then the `Areas` tab as CSV, and copy both links.
2. Add them as Worker secrets: `npx wrangler secret put MISSIONS_PEOPLE_CSV` and `npx wrangler secret put MISSIONS_AREAS_CSV`.

Sheet edits show up within about 5 minutes, with no deploy. `show_details` controls whether a person's story is shown. `badge_title` (Elder or Sister) goes on the name tag; leave it blank to show the full name instead. `photo_url` takes any https image link, and Google Drive share links are converted to a thumbnail (the file must be shared as "anyone with the link"). Rows without `lat` and `lng` are listed but not drawn on the map.

To try it locally, put the two URLs in `.dev.vars` and run `npm run preview`.

## Design

Palette, type and stripe motif match the earlier Umbraco site: cream `#f2eadb`, ink `#1e2a38`, rust, orange, gold, yellow and teal stripes, and TASA Orbiter (SIL OFL 1.1, license in `public/fonts/`) for all text. The word "AI" gets a little letter-spacing so TASA's capital I doesn't read as a lowercase l.
