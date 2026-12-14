// Tesla Fleet API token broker.
//
// Holds the Tesla refresh token in KV so Claude sessions can get a fresh access token on demand
// without a browser login each time. Tesla refresh tokens are single-use, so the broker stores
// the rotated token after every refresh.
//
// POST /api/tesla/login     (broker key)  Returns a Tesla authorize URL. Open it and approve.
// GET  /redirect                          Tesla sends the browser here. Exchanges the code and
//                                         stores the tokens. Without a valid state it falls
//                                         through to the static site.
// POST /api/tesla/token     (broker key)  Returns a current access token, refreshing if needed.
// POST /api/tesla/register  (broker key)  Re-registers the app for this domain with Tesla, so a
//                                         new public key under /.well-known takes effect.
//
// Broker key: send it as "Authorization: Bearer <TESLA_BROKER_KEY>".

// Minimal shapes for the Cloudflare APIs used here, so the file type-checks without workers-types.
interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

type TimingSafeSubtle = SubtleCrypto & { timingSafeEqual(a: ArrayBuffer, b: ArrayBuffer): boolean };

export interface TeslaEnv {
  TESLA?: KVNamespace;
  TESLA_CLIENT_ID?: string;
  TESLA_CLIENT_SECRET?: string;
  TESLA_BROKER_KEY?: string;
  TESLA_REDIRECT_URI?: string;
  TESLA_FLEET_API?: string;
}

const AUTHORIZE_URL = "https://auth.tesla.com/oauth2/v3/authorize";
const TOKEN_URL = "https://fleet-auth.prd.vn.cloud.tesla.com/oauth2/v3/token";
const SCOPES = "openid offline_access vehicle_device_data vehicle_location vehicle_cmds vehicle_charging_cmds";
const STATE_TTL_SECONDS = 600;
const REFRESH_MARGIN_MS = 5 * 60 * 1000;
const TOKENS_KEY = "tokens";

interface StoredTokens {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

// One refresh at a time per isolate, so two callers never spend the same single-use refresh token.
let refreshing: Promise<StoredTokens> | null = null;

export async function handleTesla(request: Request, env: TeslaEnv, url: URL): Promise<Response | null> {
  if (url.pathname === "/redirect") return handleCallback(env, url);
  if (!url.pathname.startsWith("/api/tesla/")) return null;

  const cfg = config(env);
  if (!cfg) return json({ ok: false, error: "not_configured" }, 503);
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
  if (!(await authorized(request, cfg.brokerKey))) return json({ ok: false, error: "unauthorized" }, 401);

  switch (url.pathname) {
    case "/api/tesla/login":
      return login(cfg);
    case "/api/tesla/token":
      return token(cfg);
    case "/api/tesla/register":
      return register(cfg, url.hostname);
    default:
      return json({ ok: false, error: "not_found" }, 404);
  }
}

interface Config {
  kv: KVNamespace;
  clientId: string;
  clientSecret: string;
  brokerKey: string;
  redirectUri: string;
  fleetApi: string;
}

function config(env: TeslaEnv): Config | null {
  if (!env.TESLA || !env.TESLA_CLIENT_ID || !env.TESLA_CLIENT_SECRET || !env.TESLA_BROKER_KEY) return null;
  if (env.TESLA_BROKER_KEY.length < 32) return null;
  return {
    kv: env.TESLA,
    clientId: env.TESLA_CLIENT_ID,
    clientSecret: env.TESLA_CLIENT_SECRET,
    brokerKey: env.TESLA_BROKER_KEY,
    redirectUri: env.TESLA_REDIRECT_URI ?? "https://johnkhigginson.com/redirect",
    fleetApi: env.TESLA_FLEET_API ?? "https://fleet-api.prd.na.vn.cloud.tesla.com",
  };
}

async function authorized(request: Request, brokerKey: string): Promise<boolean> {
  const header = request.headers.get("Authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  // Compare digests so the check takes the same time whatever the input.
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(given)),
    crypto.subtle.digest("SHA-256", enc.encode(brokerKey)),
  ]);
  return given.length > 0 && (crypto.subtle as TimingSafeSubtle).timingSafeEqual(a, b);
}

async function login(cfg: Config): Promise<Response> {
  const state = crypto.randomUUID();
  await cfg.kv.put(`state:${state}`, "1", { expirationTtl: STATE_TTL_SECONDS });
  const authorize = new URL(AUTHORIZE_URL);
  authorize.search = new URLSearchParams({
    response_type: "code",
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    scope: SCOPES,
    state,
    prompt_missing_scopes: "true",
  }).toString();
  return json({ ok: true, url: authorize.toString(), expires_in: STATE_TTL_SECONDS });
}

async function handleCallback(env: TeslaEnv, url: URL): Promise<Response | null> {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return null;

  const cfg = config(env);
  if (!cfg) return null;
  const key = `state:${state}`;
  if (!(await cfg.kv.get(key))) return page("Link expired", "Ask Claude for a new login link.", 400);
  await cfg.kv.delete(key);

  const result = await requestTokens(cfg, {
    grant_type: "authorization_code",
    code,
    redirect_uri: cfg.redirectUri,
    audience: cfg.fleetApi,
  });
  if (!result.ok) return page("Tesla login failed", result.error, 502);
  await cfg.kv.put(TOKENS_KEY, JSON.stringify(result.tokens));
  return page("Connected", "Tesla access is set up. You can close this tab.", 200);
}

async function token(cfg: Config): Promise<Response> {
  const raw = await cfg.kv.get(TOKENS_KEY);
  if (!raw) return json({ ok: false, error: "not_connected" }, 409);
  let tokens = JSON.parse(raw) as StoredTokens;

  if (tokens.expires_at - Date.now() < REFRESH_MARGIN_MS) {
    try {
      refreshing ??= refresh(cfg, tokens).finally(() => {
        refreshing = null;
      });
      tokens = await refreshing;
    } catch (err) {
      return json({ ok: false, error: "refresh_failed", detail: String(err) }, 502);
    }
  }
  return json({ ok: true, access_token: tokens.access_token, expires_at: tokens.expires_at, fleet_api: cfg.fleetApi });
}

async function refresh(cfg: Config, current: StoredTokens): Promise<StoredTokens> {
  const result = await requestTokens(cfg, { grant_type: "refresh_token", refresh_token: current.refresh_token });
  if (!result.ok) throw new Error(result.error);
  const tokens = { ...result.tokens, refresh_token: result.tokens.refresh_token || current.refresh_token };
  await cfg.kv.put(TOKENS_KEY, JSON.stringify(tokens));
  return tokens;
}

async function register(cfg: Config, domain: string): Promise<Response> {
  const partner = await requestTokens(cfg, {
    grant_type: "client_credentials",
    scope: "openid vehicle_device_data vehicle_cmds vehicle_charging_cmds",
    audience: cfg.fleetApi,
  });
  if (!partner.ok) return json({ ok: false, error: "partner_token_failed", detail: partner.error }, 502);

  const res = await fetch(`${cfg.fleetApi}/api/1/partner_accounts`, {
    method: "POST",
    headers: { Authorization: `Bearer ${partner.tokens.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ domain }),
  });
  const body = (await res.json().catch(() => ({}))) as { response?: { public_key_hash?: string; domain?: string } };
  if (!res.ok) return json({ ok: false, error: "register_failed", status: res.status, detail: body }, 502);
  return json({ ok: true, domain: body.response?.domain, public_key_hash: body.response?.public_key_hash });
}

type TokenResult = { ok: true; tokens: StoredTokens } | { ok: false; error: string };

async function requestTokens(cfg: Config, params: Record<string, string>): Promise<TokenResult> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret, ...params }),
  });
  const data = (await res.json().catch(() => ({}))) as TokenResponse;
  if (!res.ok || !data.access_token) {
    return { ok: false, error: data.error_description ?? data.error ?? `HTTP ${res.status}` };
  }
  return {
    ok: true,
    tokens: {
      access_token: data.access_token,
      refresh_token: data.refresh_token ?? "",
      expires_at: Date.now() + (data.expires_in ?? 0) * 1000,
    },
  };
}

function page(title: string, message: string, status: number): Response {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex"><title>${esc(title)}</title>
<body style="font-family:system-ui,sans-serif;background:#f2eadb;color:#1e2a38;padding:3rem 1.5rem;max-width:32rem;margin:auto">
<h1 style="font-size:1.5rem">${esc(title)}</h1><p>${esc(message)}</p></body>`;
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
