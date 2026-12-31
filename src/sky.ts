// GET /api/sky: the sun times and current weather near the visitor, for the home hero.
//
// The place comes from request.cf and is rounded to 0.25 degrees (about 28 km) before it is used.
// Only the rounded coordinates go to the weather service, with none of the visitor's headers.
// Answers are cached per rounded place with the Workers Cache API. Nothing else is stored.
// Nothing about the location is logged. The answer is always 200 with the same shape, so a weather
// outage never shows as an error in the visitor's console.

export interface Weather {
  /** WMO weather code. */
  code: number;
  /** Celsius. */
  temp: number;
  /** Wind speed in m/s, and the direction it comes from in degrees. */
  wind: number;
  dir: number;
  /** Cloud cover, 0 to 100. */
  cloud: number;
  day: number;
}

export interface Sky {
  ok: boolean;
  city: string | null;
  at: [number, number] | null;
  /** [sunrise, sunset] in epoch seconds for yesterday, today and tomorrow. */
  sun: [number, number][] | null;
  wx: Weather | null;
}

interface SkyEnv {
  /** Local testing only: replaces the weather service address. */
  SKY_API?: string;
}

interface Ctx {
  waitUntil(promise: Promise<unknown>): void;
}

type Report = Pick<Sky, "sun" | "wx">;

const UPSTREAM = "https://api.open-meteo.com/v1/forecast";
const TIMEOUT = 1500;
/** Seconds a good answer and a failure stay in the cache. */
const KEEP = 900;
const KEEP_FAILED = 60;

export async function handleSky(request: Request, env: SkyEnv, ctx: Ctx): Promise<Response> {
  if (request.method !== "GET") {
    return reply({ ok: false, error: "method_not_allowed" }, 405, "no-store", { Allow: "GET" });
  }
  const cf = (request as unknown as { cf?: Record<string, unknown> }).cf;
  const city = typeof cf?.city === "string" && cf.city ? cf.city.slice(0, 60) : null;
  const at = place(cf?.latitude, cf?.longitude);
  const report = at ? await cached(new URL(request.url).origin, at, env, ctx) : null;
  const sky: Sky = { ok: !!report, city, at, sun: report?.sun ?? null, wx: report?.wx ?? null };
  // Private: the body depends on where the visitor is.
  return reply(sky, 200, `private, max-age=${report ? 600 : 60}`);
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

async function cached(origin: string, at: [number, number], env: SkyEnv, ctx: Ctx): Promise<Report | null> {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(`${origin}/api/sky/v1/${at[0]},${at[1]}`);
  try {
    const hit = await cache.match(key);
    if (hit) return (await hit.json()) as Report | null;
  } catch {
    // A broken cache only costs one more upstream call.
  }
  const report = await readWeather(at, env.SKY_API ?? UPSTREAM);
  // A failure is stored too (as null), so an outage does not cost every visitor the full timeout.
  const copy = new Response(JSON.stringify(report), {
    headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${report ? KEEP : KEEP_FAILED}` },
  });
  ctx.waitUntil(cache.put(key, copy).catch(() => {}));
  return report;
}

/** The one call to the weather service. Returns null on any failure. */
async function readWeather([lat, lon]: [number, number], base: string): Promise<Report | null> {
  const query = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,weather_code,cloud_cover,is_day,wind_speed_10m,wind_direction_10m",
    daily: "sunrise,sunset",
    past_days: "1",
    forecast_days: "2",
    timezone: "auto",
    timeformat: "unixtime",
    wind_speed_unit: "ms",
  });
  try {
    // The signal covers reading the body as well.
    const res = await fetch(`${base}?${query}`, { signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) {
      console.error("sky upstream status", res.status);
      return null;
    }
    const data = (await res.json()) as {
      current?: Record<string, unknown>;
      daily?: { sunrise?: unknown[]; sunset?: unknown[] };
    };
    const now = data.current ?? {};
    const wx: Weather = {
      code: now.weather_code as number,
      temp: now.temperature_2m as number,
      wind: now.wind_speed_10m as number,
      dir: now.wind_direction_10m as number,
      cloud: now.cloud_cover as number,
      day: now.is_day as number,
    };
    if (!Object.values(wx).every(Number.isFinite)) throw new TypeError("shape");

    const rises = data.daily?.sunrise;
    const sets = data.daily?.sunset;
    if (!rises || !sets || rises.length < 3 || sets.length !== rises.length) throw new TypeError("shape");
    const pairs = rises.map((rise, i) => [rise, sets[i]] as [number, number]);
    if (!pairs.every((pair) => pair.every(Number.isFinite))) throw new TypeError("shape");
    // Polar night comes as a day of no length, midnight sun as a 24 hour day. The page's own formula
    // handles both from the coordinates.
    const polar = pairs.some(([rise, set]) => set - rise < 60 || set - rise > 86340);
    return { sun: polar ? null : pairs, wx };
  } catch (err) {
    // The name only. A message can carry the address, which holds the coordinates.
    console.error("sky upstream failed", err instanceof Error ? err.name : "unknown");
    return null;
  }
}
