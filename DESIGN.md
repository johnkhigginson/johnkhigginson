# Design system

Notes for anyone changing the look of johnkhigginson.com. Everything here comes from the code. If the code and this file disagree, fix the file.

## Purpose and voice

The site shows the work of John K Higginson, co-owner and engineering lead at Smartly Done. Smartly Done and Manwaring Web Solutions are one company with two names by product and region. It reads like a printed spec sheet: cream paper, flat stripes, engineering-drawing details.

- Plain language. Short sentences. Active voice.
- No em dashes anywhere (copy, code comments, commits).
- Calls to action frame working together, for example "Working on something like this? Let's talk."
- Client-facing and case study copy is written by a person and reviewed before it ships.

## Color tokens

Defined in `:root` in `src/styles/global.css`.

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#f2eadb` | Page paper, cream text on dark |
| `--ink` | `#1e2a38` | Headings, primary text, strong borders |
| `--muted` | `#3a4553` | Body text |
| `--meta` | `#5a6573` | Eyebrows, captions, small labels |
| `--hairline` | `#d9cdb8` | Thin rules and borders |
| `--surface` | `#e6dcc9` | Raised paper |
| `--rust` | `#d8412e` | Stripe 1, decorative bars and underlines only. Never text, never a fill under small text |
| `--rust-text` | `#b23a0e` | Rust as text on cream: link hover, nav hover and current, the Contact nav link |
| `--rust-fill` | `#b8341f` | Rust as a fill under cream text: reserved for cream text on a rust fill |
| `--orange` | `#ec6f2d` | Stripe 2, link underline, focus accents |
| `--gold` | `#f39a35` | Stripe 3, primary button |
| `--paper` | `#fbf6ec` | Product section background, footer mail underline |
| `--teal` | `#2a5a8c` | Base band, footer, focus ring on cream |

Project colors cycle rust, orange, gold, teal by case study order (`src/lib/work.ts`, exposed as `--c`). Bars, thin lines and arrows all use it. The next project block uses `--n` for the next study's color. The home product tiles cycle the same four.

The night section and the night hero use the night colors: `#050509`, `#0E2242`, `#205998`, an ember `#CC583A`, and `#EBD3BB` for soft text. The night section also sets `#c9c2b4` text and a `#9aa3ad` label.

### Measured contrast (WCAG 2.x)

Normal text needs 4.5:1. Large text (24px, or 18.66px bold) and UI parts need 3:1.

| Foreground on background | Ratio | Verdict |
| --- | --- | --- |
| ink on bg | 12.17 | Pass |
| muted on bg | 8.15 | Pass |
| meta on bg | 4.96 | Pass |
| teal on bg | 5.98 | Pass |
| cream on teal | 5.98 | Pass |
| ink on gold (button) | 6.57 | Pass |
| footer text and weather credit `#e2ded5` on teal | 5.32 | Pass |
| footer tint `#f2ca99` on teal | 4.65 | Pass |
| gold on teal | 3.23 | Fails normal text, do not use for small text |
| orange `#ec6f2d` on bg | 2.55 | Underlines and large shapes only |
| rust `#d8412e` on bg | 3.73 | Large text and shapes only |
| `--rust-text` `#b23a0e` on bg | 5.01 | Pass |
| cream on `--rust-fill` `#b8341f` | 4.95 | Pass |
| teal focus outline on field `#fffdf8` | 7.03 | Pass (needs 3) |
| teal focus outline on card `#f8f2e5` (form panel) | 6.40 | Pass (needs 3) |
| meta on row or next-block tint (9 to 18% project color) | 3.82 to 4.57 | Fails, so those states use `--muted` |
| muted on the same tints (worst case: rust 18%) | 6.46 | Pass |
| night sky: cream on `#205998` with the 20% ember glow | 5.86 | Pass |
| night sky: `#EBD3BB` on the same (worst case) | 4.86 | Pass |
| night header: cream on `#0E2242` | 13.25 | Pass |
| night header: gold on `#0E2242` | 7.15 | Pass |
| night section text `#c9c2b4` on `#0E2242` | 8.94 | Pass |
| night section label `#9aa3ad` on `#0E2242` | 6.20 | Pass |
| form error `#b3321f` on form panel | 5.55 | Pass |
| form success `#256a44` on form panel | 5.84 | Pass |
| ink / muted / meta on card `#f8f2e5` | 13.04 / 8.73 / 5.31 | Pass |
| ink / muted / meta on the diagram's main stage tint `#eae7df` | 11.77 / 7.88 / 4.80 | Pass |
| ink / muted / meta on `--paper` tile `#fbf6ec` | 13.51 / 9.04 / 5.50 | Pass |

Rules that came out of this pass: never set text in `--rust` or `--orange`. Use `--rust-text` for rust text and `--rust-fill` under cream text. `--rust-text` is 4.41 on `--surface`, so use it on `--bg` or lighter panels only. Home work row numbers (`.num`) are `--ink` text with a 3px underline in the project color (`text-decoration: underline 3px var(--c)`). The color is decoration only, so the text keeps the ink contrast (12.17 on cream). Never set these numbers in `--c`. Diagram step numbers (`AgentFlow` `.step`) are `--teal` (7.03 on the `#fffdf8` tile). No known contrast gaps remain.

## Typography

One family: TASA Orbiter, variable, weights 400 to 800, self-hosted at `/fonts/tasa-orbiter-vf.woff2`, preloaded. Fallback is the system sans stack. `font-synthesis: none`.

- Body: 400, 1.0625rem, line-height 1.6, `--muted`.
- h1: 500, `clamp(2.75rem, 1.4rem + 5.2vw, 5.75rem)`, letter-spacing -0.035em, line-height 1.04.
- h2: 600, `clamp(2rem, 1.5rem + 2vw, 3rem)`. h3: 600, `clamp(1.3rem, 1.1rem + 0.6vw, 1.6rem)`.
- Headings use `text-wrap: balance` and `--ink`.
- Eyebrow: 500, 0.8rem, uppercase, letter-spacing 0.12em, `--meta`.
- Wrap "AI" in `<span class="ai">` (the `ai()` helper in `src/lib/work.ts`). The capital I looks like a lowercase l next to A, so it gets extra letter-spacing.
- Numbers that change or align use `font-variant-numeric: tabular-nums`.

## Spacing and layout

- `--measure: 42rem` for reading text (`.prose`).
- `--wide: 72rem` for page width (`.wrap`).
- `--gutter: clamp(1.25rem, 4vw, 3rem)`. `.wrap` is `min(100% - 2 * gutter, wide)`, centered.
- Section gaps use `clamp()` with `vw`, for example `clamp(3rem, 7vw, 5rem)`. Do not add fixed breakpoints for spacing.
- Grids use `auto-fit` with `minmax(min(100%, Nrem), 1fr)` so they never overflow on small screens.
- Paper grain (`--grain`) sits over the whole page at 8% opacity and is hidden in print.

## Stripe motif

Rust, orange, gold, in that order, then a teal base. Always straight (the frame turns them around its corners). No gradients from one stripe into the next.

- `Stripes variant="hero"`: three bands over a teal base with a halftone dot field. Bands paint in on load and shear apart as the hero scrolls away.
- `Stripes variant="rule"`: three slim bands (10px, then 14px) as a divider, painted in by the scroll. No base. Used on the home page above "Selected work".
- `Stripes variant="footer"`: bands (6px, then 9px) on a 28px teal base, running into the footer. Used on pages that are not framed.
- `Frame` (`framed` prop on `Base`): wraps inner pages. Nested rounded bands (teal, gold, orange, rust) run along the top, down the left edge and along the bottom, meeting the teal footer. Scale `--k` is 0.5, 0.75 (40rem), 1 (64rem). The side rail fills as the page scrolls.
- Small accents (form success bar) reuse the three stripe colors as thin bars. Keep the order.
- `.halftone` sets a dot field. Pass `--dot` and `--pitch`, and add a mask.

### Grain

The stripes look printed and brushed, like light on the bag. The flat brand color stays underneath. All tiles are in `public/textures/`, written by `scripts/make-grain.mjs`.

- `speckle.png` and `speckle-teal.png` (128px): specks on the warm bands and on the teal.
- `brush.png` (512 x 48): long brush marks along each band.
- `edge-top.png` and `edge-bottom.png` (256px wide): masks that break band edges into fibres. `--e` sets the fibre depth: 6px by default, less on thin bands. `--x` shifts the tiles so bands do not repeat in step.
- `paper.png` (128px): cream flecks on the page.
- `sheen.png` (shown at 192px): cream flakes and dashes for the frame rail light.
- Hero bands also carry two faint static light streaks each.
- The frame ribbon uses the speckle tiles as SVG stroke patterns.

## Cards

Boxed content uses `.card` (`src/styles/global.css`): a plain cream box.

- Fill `#f8f2e5` (`--card-bg`), 1px blue border (`--teal`, `#2a5a8c`), 6px radius. No shadow, texture or stripes.
- `--line` (22% blue on cream) is the light blue-gray for dividers and inner borders.
- Spec sheet: a 1px `--line` divider between rows.
- Diagram tiles (nodes) are flat, with a 1px `--line` border and 4px radius. Step numbers, list markers and arrows are blue.
- Diagram zones have the same border. The trusted zone also has a 7% blue fill.
- Used by: case study spec sheet (`.spec`), contact prompt (`.cta`), contact form (`.form-wrap`), `AgentFlow` (`.flow`), `SpotlightFlow` (`.spot`).

## Components

- Button (`.btn`, `src/styles/global.css`): gold pill, 2px border, ink text, weight 600. `.btn--ghost` is outlined for dark backgrounds. `.btn--arrow` adds an arrow that nudges on hover. Focus ring is two-tone (cream gap, ink outline) so it shows on cream and on teal. Pressed state scales to 0.97. `.btn--line` is outlined for light backgrounds. The contact "Send message" and 404 buttons use the gold `.btn`. Page variants stay scoped in the page (`.night .btn`).
- Work row (home page `.row`): ink number with a project-colored underline, title, summary, side meta from 60rem. Hover and focus show a paper plate with a project-colored bar, and an arrow slides in (see Motion).
- Readouts (`.night .readouts`): three stat tiles with a 3px project-colored top border. The final value sits in a visually hidden span. A visible `aria-hidden` span counts up once.
- `SpotlightFlow`: the diagrams on five case studies. One component, with the content in `src/data/spotlight-diagrams.ts`, picked by the `diagram` front matter field. Tiles are `--paper`. Lanes run in a row from 64rem and stack below it. Arrows: three stripes mean data moves, two heads mean it syncs both ways, and a dashed blue line means read only. Every arrow has a text label. Every figure has a caption that says the whole flow in words. Icons and arrows are `aria-hidden`. No hover lift on the tiles.
- Case study spec sheet (`.spec`): a `.card` with Role, Year and the live links. Hairlines separate the rows. From 40rem, Role and Year share a row.
- Case study contact prompt (`.cta` in `work/[slug].astro`): a `.card` with the heading "Need something like this?", a line about Smartly Done, a `.btn btn--arrow` and a text link. Sits above "Next project".
- Footer (`Base.astro`): teal, halftone dots toward the lower right. A large mailto line (clamped up to 3rem, wraps with `overflow-wrap: anywhere`) from `site.email`, with a smaller one for `site.personalEmail` under it. The five nav links sit in one wrapping row. Text uses solid tints, never opacity. Focus ring is cream.
- Contact form (`contact.astro`): each field sits in a `.field` with a hidden `.field-error`. Errors set `aria-invalid` and `aria-describedby`, clear on input, and move focus to the first invalid field. Status text is a polite live region. Success shows a stripe accent bar.

## Motion

- CSS for animation, except the frame draw-in (Web Animations API) and the hover effects that follow the pointer (a small rAF loop). Scroll effects use `animation-timeline: view()` or `scroll()`.
- A `view()` timeline measures against the nearest scroll container. Use `overflow: clip`, not `hidden`, around anything with one.
- Every animation sits inside `@media (prefers-reduced-motion: no-preference)`. Scroll effects also sit inside `@supports (animation-timeline: view())`. Without support, or with reduced motion, the page is static and complete.
- Animate `translate`, `scale`, `transform` and `opacity`. No layout properties. The one exception is `clip-path`, for the paint front on stripe bands. `translate` and `scale` belong to entrance and scroll animations, so hover uses `transform` on any element that has them.
- No scroll-jacking. No full-page shaders or canvas backgrounds. There are two kinds of canvas: the click splash, built on the first click and hidden unless paint is moving, and the weather canvas in the home hero.
- JS stays minimal and optional: the email copy button, the contact form, the hover effects, the click splash, the golf tee, day and night, weather. Each one works, or degrades to final content, without animation.
- Page transitions use `@view-transition` and turn off under reduced motion.
- Color changes on hover and focus stay under reduced motion. Only movement and timed transitions are gated.
- Hover-driven movement (lift, sweep, underline draw, arrow nudge) sits inside `@media (hover: hover) and (pointer: fine)`. Colour-only hover changes and every `:focus-visible` rule stay outside it. Movement transitions sit inside the no-preference query and use `cubic-bezier(0.22, 1, 0.36, 1)`.
- Every hover effect below is mouse only and off under reduced motion (CSS media queries, plus `src/lib/hover.ts` in scripts). Touch keeps plain color changes. Extra elements are built on the first real mouse move, are `aria-hidden`, and take no pointer events.
- One pointer tracker and one rAF loop (`src/lib/pointer.ts`). All reads happen before all writes. The loop stops when nothing moves. It keeps running while the pointer rests within reach of a stripe set, so the flecks can drift.
- Stripe bend (`src/lib/stripe-bend.ts`): the stripes are strings. Each band swells toward the pointer, starting 140px away, follows it, sends a wave outward and wobbles to rest. Crossing a band plucks it. Bands are cut into slices that are skewed and moved. Each slice holds a shifted full-width copy of its band, so grain and edge masks line up. At rest the slices are hidden.

| Stripe set | Bends | Peak per band (outer to inner as listed) |
| --- | --- | --- |
| Hero | up | rust 30, orange 20, gold 11px |
| Footer | up | rust 16, orange 11, gold 6px |
| Rule | up | rust 16, orange 11, gold 6px |
| Night `.trail` | up | rust 18, orange 12, gold 6px |
| Frame top and bottom runs | away from teal | gold 8, orange 15, rust 23px (teal stays put) |

- Flecks (`src/lib/flecks.ts`): cream specks and short dashes light up on a bent set near the pointer. Each has its own weight. They trail the bend, scatter from the pointer, drift and twinkle while it stays, then settle and fade. The hero's light streaks trail, ripple and slide, and come to rest where the band paints them. All are composited spans moved by transform and opacity, and flecks share a fixed pool of at most 240 per set. Flecks only. A flat cream wash over orange reads as peach.
- Frame: the bend uses flat strips over the straight runs, and a `clip-path` hides that stretch of the SVG. Four streaks of light track the pointer along the left rail. A glint runs once, on the first entry after the draw-in.
- Cards: lift 4px, a 2px blue border draws around clockwise, a blue light follows the pointer, and three stripes slide in from the side the pointer entered. The contact form (`.card--still`) does not lift, and its light fades while a field has focus.
- Diagram tiles: lift 3px, border turns full blue.
- Work rows and next project: paper plate with the project color bar (rows), three stripes wipe along the bottom, text shifts 10px, arrow grows, blue light follows. Keyboard focus shows the same end state.
- Buttons: ink with rust, orange and gold bars on the leading edge wipes in (gold with ink text on the night section). Main calls to action (`data-magnet`) also lean toward a nearby pointer, at most 10px across and 6px down.
- Nav, wordmark, footer and contact email links: three 2px stripes wipe in from the left and out to the right. The current page keeps its solid line.
- Product and night tiles tilt up to 5 degrees and their color bar grows. Linked logos tilt up to 6 degrees. Never filter or recolor a logo.
- "For clients" items: a three-stripe tick slides in and the text shifts.
- Light strength: blue at 10% is the cap on cards and rows. At 12%, `--meta` text on a card drops under 4.5:1.
- Case studies reveal only the section headings (`h2`) on scroll, not the whole body.

## Playful extras

### Painted stripes

- A band is revealed by a ragged `clip-path` front (`paint` and `paint-hero` in `global.css`). The band never stretches, so grain and fibre edges stay still. `--tip` varies the raggedness per band.
- Hero: on load, starting part painted. Rule, footer and night `.trail`: driven by a `view()` timeline. Keep `animation-timeline` in its own, more specific rule.
- Without `view()` timelines, `src/lib/stripe-paint.ts` paints each set once when it scrolls into view.
- Nothing lights or bends a band until its paint is finished (`src/lib/painted.ts`).
- Reduced motion and print: fully drawn.

### Click splash

- `src/lib/paint-fx.ts` and `paint-layer.ts`. Mouse only, off under reduced motion, loaded on the first mouse move. Runs on the shared loop.
- Splash: a click on open page bursts 26 flecks of 10 to 18px in rust, orange, gold and blue (paper instead of blue on dark surfaces). Never on controls, drags, text selection or keyboard clicks.
- Paint does not fade by opacity, because half-clear gold on cream reads as peach. It shrinks.

### Hidden tee

- `Golf.astro`, on the home page footer stripes. A real button, 44px, with a cream focus ring edged in ink. Hidden without script.
- About 3s by the Web Animations API. A polite status says "In the hole."
- The cup, pin and flag then stay. `sessionStorage` (`golf-holed`) brings them back after a reload or a return to the home page in the same tab. A ball returns to the tee, and a replay leaves the flag standing.
- Flag: the rust, orange and gold bands as a brushed pennant with a slight wave, ragged fly ends and the speckle and brush tiles. Pin: slim blue with a cream edge and a gold cap. Cup: a cut in the blue band that shows the three stripes in its far wall.
- The flag now stays, so the pin is short enough to stand clear of the closing buttons at every width.
- Ball: paper with a blue edge and a small shadow, so it reads on cream.
- Reduced motion shows the cup and flag at once, with no flight or flutter. A change of width mid-shot ends it the same way.

### Day and night

- `src/lib/sky-head.js`, inlined in the head of the home page only. The first paint uses sun times from the time zone, which can be off by up to about an hour, and more for unlisted zones. The times computed by `/api/sky` then replace them and are kept in `sessionStorage` for the tab.
- `<html>` gets `data-sky` (`day`, `dusk`, `night`) and `--night` (0 to 1). Colors change in the header and hero only. Stripe colors stay the same.
- Dusk is 40 minutes after sunset and before sunrise. Text flips once, at sunset. Only the dark skies blend after that.
- Test with `?night=1`, `?night=dusk` and `?night=0`.

### Weather

- `GET /api/sky` (`src/sky.ts`): city, rounded coordinates, sun times, current weather and its source.
- Sun times are computed in the Worker with the NOAA solar equations (`src/sky-sun.ts`), so they hold when no weather service answers. Polar day or night gives `sun: null`, and the page works it out from the coordinates.
- Weather (`src/sky-weather.ts`): US places use the National Weather Service (latest station report, gaps filled from the hourly forecast). Everywhere else, and when the NWS fails, MET Norway Locationforecast. Both become WMO codes. Neither needs a key. Both need the identifying User-Agent.
- Cache, per 0.25 degree cell: conditions 15 minutes (5 when MET stands in for the NWS, 1 for a failure), NWS station lookup 1 day, MET series until its `Expires`, then revalidated with `If-Modified-Since`.
- Timeouts: 3 s for the NWS as a whole, 1.5 s for MET. The page waits 5.5 s.
- Privacy: nothing about the location is logged. `wrangler.jsonc` turns invocation logs and traces off, because they record the request location and the outgoing addresses.
- Local testing: `--var NWS_API:http://127.0.0.1:PORT` and `--var MET_API:...` point at stand-ins. Only loopback addresses are accepted.
- `src/lib/weather.ts` fetches once, writes the note in the hero base and maps the weather code. `src/lib/weather-fx.ts` draws snow, rain and the sun on one canvas behind the hero text, on the shared loop. A second narrow canvas over the rust band draws settled snow and splashes. Haze and sheen are CSS layers. Wind sways the hero stripes in gusts.
- Particles fade out around small text and stay faint behind the headline. Keep haze under 0.05 average behind small text.
- The note carries a Pause button and no credit. NWS data is public domain, so it needs none. Reduced motion draws one still picture.
- When MET Norway data is shown, the footer carries "Weather data: MET Norway", linked to https://www.met.no (the license asks for it, do not remove). This includes MET standing in for a failed NWS. It is 11px in the footer text color with a teal halo against the speckle. It lines up with the copyright and sits in the footer's bottom padding, so nothing moves. NWS, previews and no weather show nothing.
- Test with `?weather=snow|rain|clouds|sun|wind|storm`, alone or with `?night=`.

## Accessibility

- Target WCAG 2.2 AA. Measure new color pairs before using them and add them to the table above.
- Never use opacity to lower text contrast. Use a solid color.
- Every interactive element needs a visible `:focus-visible` ring. The global ring is teal 2px. On teal or dark backgrounds, override it (footer: cream, buttons: two-tone).
- Decorative elements get `aria-hidden="true"`. Animated numbers must not announce intermediate values.
- Forms: visible labels, `aria-invalid`, `aria-describedby` to a specific message, a live region for status, a honeypot hidden from people.
- Keep the skip link and `lang="en"`. Use real links and buttons.
- Nav and footer links have about 44px tall hit areas (`padding-block`).
- The header is sticky above 40rem. `html` has `scroll-padding-top` (6rem, 1rem under 40rem) so anchors and focused elements clear it.
- Form fields show a 2px teal outline on focus. Do not rely on the orange underline.

## File map

- `src/styles/global.css`: tokens, base type, buttons, `.card`, motion helpers (`.rise`, `.reveal`, `a.sweep`).
- `src/layouts/Base.astro`: head and meta, header, footer, frame switch.
- `src/components/Stripes.astro`: hero, rule and footer stripe bands.
- `src/components/Golf.astro`: the hidden tee.
- `src/lib/stripe-paint.ts`, `painted.ts`: paint fallback and the "is it painted" check.
- `src/lib/paint-fx.ts`, `paint-layer.ts`: click splash.
- `src/lib/sky-head.js`: day and night.
- `src/sky.ts`, `sky-sun.ts`, `sky-weather.ts`: the endpoint, sun times and weather services.
- `src/lib/weather.ts`, `weather-fx.ts`: live weather on the page.
- `src/lib/hover.ts`: the check for hover motion. `src/lib/pointer.ts`: the shared tracker and loop.
- `src/lib/stripe-bend.ts`: the stripe bend. `src/lib/flecks.ts`: its flecks of light. `src/lib/hover-fx.ts`: light, tilt and magnet.
- `src/components/Frame.astro`: the corner-turn frame for inner pages.
- `src/components/AgentFlow.astro`: the diagram for the agent operations case study.
- `src/components/SpotlightFlow.astro`, `src/data/spotlight-diagrams.ts`: the diagrams for the other five spotlights.
- `src/pages/index.astro`: hero, focus areas, night section, work list.
- `src/pages/work/[slug].astro`: case study layout, contact prompt, next project link.
- `src/pages/contact.astro`, `resume.astro`, `404.astro`: other pages.
- `src/content/work/`: case study Markdown. `src/lib/work.ts`: numbers, colors, `ai()`.
- `src/data/site.ts`: email, links, public Turnstile key. `src/worker.ts`: form endpoint. Do not change the request format.
