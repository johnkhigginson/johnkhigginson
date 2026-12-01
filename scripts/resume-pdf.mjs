// Prints /resume from a running local server to public/resume.pdf.
// Usage: npm run build && npx wrangler dev --port 8787 (in another shell), then npm run resume:pdf
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const url = process.env.RESUME_URL ?? "http://localhost:8787/resume";
const out = resolve("public/resume.pdf");
const chrome = process.env.CHROME ?? "google-chrome";

execFileSync(
  chrome,
  ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${out}`, url],
  { stdio: "inherit" },
);
console.log(`Wrote ${out}`);
