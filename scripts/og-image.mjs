// Renders public/og-smartly-done.png (1200x630) with headless Chrome, the same browser resume-pdf.mjs uses.
// Usage: node scripts/og-image.mjs. Override the binary with CHROME=...
// The font is loaded from public/fonts (SIL OFL, license file sits beside it).
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const out = resolve("public/og-smartly-done.png");
const font = pathToFileURL(resolve("public/fonts/tasa-orbiter-vf.woff2")).href;
const logo = pathToFileURL(resolve("public/logos/smartlydone-blue.png")).href;
const chrome = process.env.CHROME ?? "google-chrome";

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: "TASA Orbiter"; src: url("${font}") format("woff2"); font-weight: 400 800; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { background: #f2eadb; color: #1e2a38; font-family: "TASA Orbiter", sans-serif; position: relative; }
.stripes { position: absolute; left: 0; right: 0; top: 0; display: flex; flex-direction: column; gap: 8px; }
.stripes span { display: block; }
.copy { position: absolute; left: 80px; right: 80px; top: 208px; }
img { display: block; width: 300px; height: auto; margin: 0 0 28px -11px; }
h1 { font-weight: 600; font-size: 112px; line-height: 1.05; letter-spacing: -0.02em; }
p { margin-top: 24px; font-weight: 400; font-size: 34px; line-height: 1.3; white-space: nowrap; }
.base { position: absolute; left: 0; right: 0; bottom: 0; height: 36px; background: #2a5a8c; }
</style></head><body>
<div class="stripes">
  <span style="height:28px;background:#d8412e"></span>
  <span style="height:36px;background:#ec6f2d"></span>
  <span style="height:36px;background:#f39a35"></span>
  <span style="height:36px;background:#fbf6ec"></span>
</div>
<div class="copy">
  <img src="${logo}" alt="">
  <h1>John K Higginson</h1>
  <p>Co-owner and engineering lead at Smartly Done</p>
</div>
<div class="base"></div>
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), "og-"));
const page = join(dir, "og.html");
writeFileSync(page, html);
try {
  execFileSync(
    chrome,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--hide-scrollbars",
      "--allow-file-access-from-files",
      "--force-device-scale-factor=1",
      "--window-size=1200,630",
      "--virtual-time-budget=3000",
      `--screenshot=${out}`,
      pathToFileURL(page).href,
    ],
    { stdio: "inherit" },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`Wrote ${out}`);
