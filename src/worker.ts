// Worker for johnkhigginson.com.
//
// Static pages are served straight from assets. Only /api/* and /redirect reach this script (see
// run_worker_first in wrangler.jsonc), so normal page views stay free static requests.
//
// POST /api/contact
//   1. Rejects bots with a honeypot field and a Cloudflare Turnstile check.
//   2. Validates the fields.
//   3. Sends the message to CONTACT_TO through Cloudflare Email Routing (the EMAIL binding),
//      with Reply-To set to the sender so a reply goes straight back to them.
//
// GET /api/sky: sun times and weather near the visitor, see src/sky.ts.
//
// /api/tesla/* and /redirect: Tesla Fleet API token broker, see src/tesla.ts.

import { EmailMessage } from "cloudflare:email";
import { handleSky } from "./sky";
import { handleTesla, type TeslaEnv } from "./tesla";

interface SendEmail {
  send(message: EmailMessage): Promise<void>;
}

interface Env extends TeslaEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  TURNSTILE_SECRET?: string;
  EMAIL?: SendEmail;
  CONTACT_FROM?: string;
  CONTACT_TO?: string;
  /** Local testing only, see src/sky.ts. */
  NWS_API?: string;
  MET_API?: string;
}

const LIMITS = { name: 100, email: 200, company: 120, message: 5000 };
const EMAIL_PATTERN = /^[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:]{2,}$/;

export default {
  async fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") return handleContact(request, env);
    if (url.pathname === "/api/sky") return handleSky(request, env, ctx);
    const tesla = await handleTesla(request, env, url);
    if (tesla) return tesla;
    if (url.pathname.startsWith("/api/")) return json({ ok: false, error: "not_found" }, 404);
    return env.ASSETS.fetch(request);
  },
};

async function handleContact(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  const field = (key: string) => String(form.get(key) ?? "").trim();
  const name = oneLine(field("name"));
  const email = oneLine(field("email"));
  const company = oneLine(field("company"));
  const message = field("message").replace(/\r\n?|\n/g, "\r\n");

  // Honeypot: real visitors never see this field. Pretend success so bots learn nothing.
  if (field("website")) return json({ ok: true });

  const problems: string[] = [];
  if (!name || name.length > LIMITS.name) problems.push("name");
  if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.email) problems.push("email");
  if (company.length > LIMITS.company) problems.push("company");
  if (message.length < 10 || message.length > LIMITS.message) problems.push("message");
  if (problems.length) return json({ ok: false, error: "invalid", fields: problems }, 400);

  if (!env.TURNSTILE_SECRET) return json({ ok: false, error: "not_configured" }, 503);
  const human = await verifyTurnstile(
    field("cf-turnstile-response"),
    env.TURNSTILE_SECRET,
    request.headers.get("CF-Connecting-IP"),
  );
  if (!human) return json({ ok: false, error: "verification_failed" }, 400);

  if (!env.EMAIL || !env.CONTACT_FROM || !env.CONTACT_TO) return json({ ok: false, error: "not_configured" }, 503);

  const raw = buildMessage({
    from: env.CONTACT_FROM,
    to: env.CONTACT_TO,
    replyTo: email,
    subject: `Site contact from ${name}${company ? ` (${company})` : ""}`,
    body: [
      `Name: ${name}`,
      `Email: ${email}`,
      company ? `Company: ${company}` : null,
      "",
      message,
      "",
      "Sent from the contact form on johnkhigginson.com",
    ]
      .filter((line) => line !== null)
      .join("\r\n"),
  });

  try {
    await env.EMAIL.send(new EmailMessage(env.CONTACT_FROM, env.CONTACT_TO, raw));
  } catch (err) {
    console.error("contact send failed", err);
    return json({ ok: false, error: "send_failed" }, 502);
  }
  return json({ ok: true });
}

async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean> {
  if (!token) return false;
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    console.error("turnstile verify failed", err);
    return false;
  }
}

// Strips line breaks so user input can never add or split an email header.
function oneLine(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ").trim();
}

// RFC 2047 encoding so names with accents or emoji survive in the subject line.
function encodeHeader(value: string): string {
  if (/^[\x20-\x7e]*$/.test(value)) return value;
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function buildMessage(m: { from: string; to: string; replyTo: string; subject: string; body: string }): string {
  const domain = m.from.split("@")[1] ?? "localhost";
  return [
    `From: John K Higginson site <${m.from}>`,
    `To: <${m.to}>`,
    `Reply-To: <${m.replyTo}>`,
    `Subject: ${encodeHeader(m.subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    m.body,
  ].join("\r\n");
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
