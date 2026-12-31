// GET /api/sky: the sun times and current weather near the visitor, for the home hero.
//
// The place comes from request.cf and is rounded to 0.25 degrees (about 28 km) before it is used.
// Sun times are worked out here (src/sky-sun.ts). Weather comes from the National Weather Service for
// US places, and from MET Norway for everywhere else or when the NWS fails (src/sky-weather.ts).
// Only the rounded coordinates go to them, with none of the visitor's headers.
// Answers are cached per rounded place with the Workers Cache API. Nothing else is stored.
// Nothing about the location is logged. A GET is always answered 200 with the same shape, so a weather
// outage never shows as an error in the visitor's console.

import { isUp, sunTimes } from "./sky-sun";
import { Fail, MET, NWS, readMet, readNws, usesNws, type Conditions, type Providers, type Store } from "./sky-weather";

export interface Weather extends Conditions {
  /** 1 while the sun is up. */
  day: number;
}

export type Source = "nws" | "met";

export interface Sky {
  ok: boolean;
  city: string | null;
  at: [number, number] | null;
  /** [sunrise, sunset] in epoch seconds for yesterday, today and tomorrow. */
  sun: [number, number][] | null;
  wx: Weather | null;
  /** Who the weather came from, for the credit on the page. */
  source: Source | null;
}

interface SkyEnv {
  /** Local testing only: stand-ins for the weather services. Only loopback addresses are accepted. */
  NWS_API?: string;
  MET_API?: string;
}

interface Ctx {
  waitUntil(promise: Promise<unknown>): void;
}

type Report = { wx: Conditions; source: Source } | { wx: null; source: null };

/** Seconds in the cache: a good answer, MET standing in for a failed NWS, and a failure. */
const KEEP = 900;
const KEEP_STAND_IN = 300;
const KEEP_FAILED = 60;

export async function handleSky(request: Request, env: SkyEnv, ctx: Ctx): Promise<Response> {
  if (request.method !== "GET") {
    return reply({ ok: false, error: "method_not_allowed" }, 405, "no-store", { Allow: "GET" });
  }
  const cf = (request as unknown as { cf?: Record<string, unknown> }).cf;
  const city = typeof cf?.city === "string" && cf.city ? cf.city.slice(0, 60) : null;
  const at = place(cf?.latitude, cf?.longitude);
  const now = Math.floor(Date.now() / 1000);

  let sun: Sky["sun"] = null;
  let report: Report = { wx: null, source: null };
  let wx: Weather | null = null;
  if (at) {
    sun = sunTimes(now, at[0], at[1]);
    try {
      report = await weather(new URL(request.url).origin, at, cf?.country, env, ctx, now);
    } catch (err) {
      note("sky failed", err);
    }
    if (report.wx) wx = { ...report.wx, day: isUp(now, at[0], at[1], sun) ? 1 : 0 };
  }
  const sky: Sky = { ok: !!wx, city, at, sun, wx, source: report.source };
  // Private: the body depends on where the visitor is.
  return reply(sky, 200, `private, max-age=${wx ? 600 : 60}`);
}

function reply(body: unknown, status: number, cache: string, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache, ...headers },
  });
}

/** cf gives latitude and longitude as strings, and either can be missing. */
function place(latitude: unknown, longitude: unknown): [number, number] | null {
  const lat = typeof latitude === "string" ? parseFloat(latitude) : NaN;
  const lon = typeof longitude === "string" ? parseFloat(longitude) : NaN;
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return null;
  const round = (v: number) => Math.round(v * 4) / 4 || 0;
  return [round(lat), round(lon)];
}

/** The reason only. An error message can carry an address, which holds the coordinates. */
function note(what: string, err: unknown): void {
  console.error(what, err instanceof Fail ? err.message : err instanceof Error ? err.name : "unknown");
}

/** The test stand-in if it is on this machine, else the real service. */
function service(override: string | undefined, real: string): string {
  if (override && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(override)) return override;
  return real;
}

function cacheStore(origin: string, ctx: Ctx): Store {
  const cache = (caches as unknown as { default: Cache }).default;
  // Bump the version when a stored shape changes.
  const key = (name: string) => new Request(`${origin}/api/sky/v2/${name}`);
  return {
    async read<T>(name: string): Promise<T | null> {
      try {
        const hit = await cache.match(key(name));
        return hit ? ((await hit.json()) as T) : null;
      } catch {
        // A broken cache only costs one more upstream call.
        return null;
      }
    },
    write(name, value, seconds) {
      const copy = new Response(JSON.stringify(value), {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${seconds}` },
      });
      ctx.waitUntil(cache.put(key(name), copy).catch(() => {}));
    },
  };
}

async function weather(
  origin: string,
  at: [number, number],
  country: unknown,
  env: SkyEnv,
  ctx: Ctx,
  now: number,
): Promise<Report> {
  const store = cacheStore(origin, ctx);
  const us = usesNws(country, at);
  // The route is part of the key: one rounded cell can hold visitors on both sides of a border.
  const name = `wx/${us ? "us" : "world"}/${at[0]},${at[1]}`;
  const hit = await store.read<Report>(name);
  if (hit) return hit;

  const providers: Providers = { nws: service(env.NWS_API, NWS), met: service(env.MET_API, MET) };
  let report: Report = { wx: null, source: null };
  if (us) {
    try {
      report = { wx: await readNws(at, providers.nws, store, now), source: "nws" };
    } catch (err) {
      note("sky nws failed", err);
    }
  }
  if (!report.wx) {
    try {
      report = { wx: await readMet(at, providers.met, store, now), source: "met" };
    } catch (err) {
      note("sky met failed", err);
    }
  }
  // A failure is stored too, so an outage does not cost every visitor the full timeout.
  store.write(name, report, !report.wx ? KEEP_FAILED : us && report.source === "met" ? KEEP_STAND_IN : KEEP);
  return report;
}
