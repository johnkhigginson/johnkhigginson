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

The night section on the home page uses its own darks: `#0f1620`, `#141e2c`, `#1d3350`, `#24466b`, with text `#c9c2b4`, `#d8d1c3`, `#b9b2a5`, `#9aa3ad`.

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
| footer text `#e2ded5` on teal | 5.32 | Pass |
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
| night text `#c9c2b4` on `#141e2c` | 9.47 | Pass |
| night label `#b9b2a5` on `#141e2c` | 7.97 | Pass |
| form error `#b3321f` on form panel | 5.55 | Pass |
| form success `#256a44` on form panel | 5.84 | Pass |
| ink / muted / meta on card `#f8f2e5` | 13.04 / 8.73 / 5.31 | Pass |

Rules that came out of this pass: never set text in `--rust` or `--orange`. Use `--rust-text` for rust text and `--rust-fill` under cream text. `--rust-text` is 4.41 on `--surface`, so use it on `--bg` or lighter panels only. Home work row numbers (`.num`) are `--ink` text with a 3px underline in the project color (`text-decoration: underline 3px var(--c)`). The color is decoration only, so the text keeps the ink contrast (12.17 on cream). Never set these numbers in `--c`. Diagram step numbers (`AgentFlow` `.step`, `StepFlow` `.num`) are `--teal` (7.03 on the `#fffdf8` tile). No known contrast gaps remain.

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

- `Stripes variant="hero"`: three bands over a teal base with a halftone dot field. Bands sweep in on load and shear apart as the hero scrolls away.
- `Stripes variant="rule"`: three thin bands (5px, then 7px) as a divider. No base.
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
- Hero bands also carry two faint static light streaks each.
- The frame ribbon uses the speckle tiles as SVG stroke patterns.

## Cards

Boxed content uses `.card` (`src/styles/global.css`): a plain cream box.

- Fill `#f8f2e5` (`--card-bg`), 1px blue border (`--teal`, `#2a5a8c`), 6px radius. No shadow, texture or stripes.
- `--line` (22% blue on cream) is the light blue-gray for dividers and inner borders.
- Spec sheet: a 1px `--line` divider between rows.
- Diagram tiles (nodes and steps) are flat, with a 1px `--line` border and 4px radius. Step numbers, list markers and arrows are blue.
- Diagram zones have the same border. The trusted zone also has a 7% blue fill.
- Used by: case study spec sheet (`.spec`), contact prompt (`.cta`), contact form (`.form-wrap`), `AgentFlow` (`.flow`) and `StepFlow` (`.steps`).

## Components

- Button (`.btn`, `src/styles/global.css`): gold pill, 2px border, ink text, weight 600. `.btn--ghost` is outlined for dark backgrounds. `.btn--arrow` adds an arrow that nudges on hover. Focus ring is two-tone (cream gap, ink outline) so it shows on cream and on teal. Pressed state scales to 0.97. `.btn--line` is outlined for light backgrounds. The contact "Send message" and 404 buttons use the gold `.btn`. Page variants stay scoped in the page (`.night .btn`).
- Work row (home page `.row`): ink number with a project-colored underline, title, summary, side meta from 60rem. A project-colored bar grows in behind the row on hover and focus, and an arrow slides in.
- Readouts (`.night .readouts`): three stat tiles with a 3px project-colored top border. The final value sits in a visually hidden span. A visible `aria-hidden` span counts up once.
- Case study spec sheet (`.spec`): a `.card` with Role, Year and the live links. Hairlines separate the rows. From 40rem, Role and Year share a row.
- Case study contact prompt (`.cta` in `work/[slug].astro`): a `.card` with the heading "Need something like this?", a line about Smartly Done, a `.btn btn--arrow` and a text link. Sits above "Next project".
- Footer (`Base.astro`): teal, halftone dots toward the lower right. A large mailto line (clamped up to 3rem, wraps with `overflow-wrap: anywhere`) from `site.email`, with a smaller one for `site.personalEmail` under it. The five nav links sit in one wrapping row. Text uses solid tints, never opacity. Focus ring is cream.
- Contact form (`contact.astro`): each field sits in a `.field` with a hidden `.field-error`. Errors set `aria-invalid` and `aria-describedby`, clear on input, and move focus to the first invalid field. Status text is a polite live region. Success shows a stripe accent bar.

## Motion

- CSS for animation, except the frame draw-in and the stripe hovers, which use the Web Animations API. Scroll effects use `animation-timeline: view()` or `scroll()`.
- Every animation sits inside `@media (prefers-reduced-motion: no-preference)`. Scroll effects also sit inside `@supports (animation-timeline: view())`. Without support, or with reduced motion, the page is static and complete.
- Animate `translate`, `scale` and `opacity`. No layout properties.
- No scroll-jacking. No full-page shaders or canvas backgrounds.
- JS stays minimal and optional: the email copy button, the contact form, the readout count-up. Each one works, or degrades to final content, without animation.
- Page transitions use `@view-transition` and turn off under reduced motion.
- Color changes on hover and focus stay under reduced motion. Only movement and timed transitions are gated.
- Hover-driven movement (lift, sweep, underline draw, arrow nudge) sits inside `@media (hover: hover) and (pointer: fine)`. Colour-only hover changes and every `:focus-visible` rule stay outside it. Movement transitions sit inside the no-preference query and use `cubic-bezier(0.22, 1, 0.36, 1)`.
- Stripe hover (mouse only, never under reduced motion, checked by `src/lib/hover.ts`): a ripple lift, in `src/lib/stripe-hover.ts`. Each band rises over a soft shadow in a quick wave, then settles. One run per hover, under 900ms. No layout shift.
  - Framed pages: a short glint runs along the visible part of the ribbon when the pointer enters the frame, and again when it moves onto a band. It waits until the draw-in is done.
  - The CSS entrance and scroll animations use `scale` and `translate`. Hover uses `transform`, so they never collide.
- Case studies reveal only the section headings (`h2`) on scroll, not the whole body.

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
- `src/lib/hover.ts`: the check for hover motion. `src/lib/stripe-hover.ts`: the ripple lift.
- `src/components/Frame.astro`: the corner-turn frame for inner pages.
- `src/components/AgentFlow.astro`, `StepFlow.astro`: diagrams for case studies.
- `src/pages/index.astro`: hero, focus areas, night section, work list.
- `src/pages/work/[slug].astro`: case study layout, contact prompt, next project link.
- `src/pages/contact.astro`, `resume.astro`, `404.astro`: other pages.
- `src/content/work/`: case study Markdown. `src/lib/work.ts`: numbers, colors, `ai()`.
- `src/data/site.ts`: email, links, public Turnstile key. `src/worker.ts`: form endpoint. Do not change the request format.
