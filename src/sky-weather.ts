// Current weather from the US National Weather Service or MET Norway, both turned into the same shape
// with WMO weather codes, which src/lib/weather.ts draws from.
//
// Nothing here logs an address or an error message: both can carry the coordinates.

export interface Conditions {
  /** WMO weather code. */
  code: number;
  /** Celsius. */
  temp: number;
  /** Wind speed in m/s, and the direction it comes from in degrees. */
  wind: number;
  dir: number;
  /** Cloud cover, 0 to 100. */
  cloud: number;
}

export interface Store {
  read<T>(name: string): Promise<T | null>;
  write(name: string, value: unknown, seconds: number): void;
}

export interface Providers {
  nws: string;
  met: string;
}

type At = [number, number];
type Json = Record<string, any>;

export const NWS = "https://api.weather.gov";
export const MET = "https://api.met.no";

/** Both services ask callers to say who they are. */
const NWS_AGENT = "johnkhigginson.com (john@smartlydone.com)";
const MET_AGENT = NWS_AGENT;

/** Milliseconds: each provider as a whole, and any one NWS request. */
const NWS_BUDGET = 3000;
const NWS_STEP = 2000;
const MET_BUDGET = 1500;

/** A failure whose message is fixed text, so it is safe to log. */
export class Fail extends Error {}

/**
 * GET JSON from one trusted origin. Redirects are followed by hand, so a link or a Location header
 * can never send a request anywhere else.
 */
async function get(
  link: string,
  origin: string,
  signal: AbortSignal,
  headers: Record<string, string>,
): Promise<Response> {
  let url = new URL(link);
  for (let hop = 0; hop < 4; hop++) {
    if (url.origin !== origin || url.username || url.password) throw new Fail("untrusted link");
    const res = await fetch(url.href, { headers, signal, redirect: "manual" });
    if (![301, 302, 303, 307, 308].includes(res.status)) return res;
    const next = res.headers.get("Location");
    await res.body?.cancel();
    if (!next) break;
    url = new URL(next, url);
  }
  throw new Fail("redirect");
}

const finite = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

const fromCloud = (cloud: number): number => (cloud < 10 ? 0 : cloud < 30 ? 1 : cloud < 70 ? 2 : 3);

// ---- National Weather Service ----

/** Territories the NWS also serves, which cf.country names on their own. */
const US = ["US", "PR", "GU", "VI", "AS", "MP"];
/** Rough boxes [south, north, west, east], used only when the country is unknown. */
const COVERED = [
  [24.5, 49.5, -125, -66.75],
  [51, 72, -180, -129],
  [18.5, 22.5, -161, -154],
  [17.5, 18.75, -68, -64.5],
  [13, 21, 144, 146.25],
  [-14.75, -14, -171, -169],
];

export function usesNws(country: unknown, [lat, lon]: At): boolean {
  if (typeof country === "string" && country && country !== "XX" && country !== "T1") return US.includes(country);
  return COVERED.some(([s, n, w, e]) => lat >= s && lat <= n && lon >= w && lon <= e);
}

interface Place {
  station: string | null;
  forecast: string;
}

export async function readNws(at: At, base: string, store: Store, now: number): Promise<Conditions> {
  const origin = new URL(base).origin;
  const budget = AbortSignal.timeout(NWS_BUDGET);
  const json = async (link: string): Promise<Json> => {
    const signal = AbortSignal.any([budget, AbortSignal.timeout(NWS_STEP)]);
    const res = await get(link, origin, signal, { "User-Agent": NWS_AGENT, Accept: "application/geo+json" });
    if (!res.ok) {
      await res.body?.cancel();
      throw new Fail(`status ${res.status}`);
    }
    return (await res.json()) as Json;
  };

  // Which station and forecast grid serve this place. Good for about a day.
  const name = `nws-place/${at[0]},${at[1]}`;
  let place = await store.read<Place>(name);
  let stations = "";
  if (!place) {
    const point = (await json(`${base}/points/${at[0]},${at[1]}`)).properties;
    if (typeof point?.forecastHourly !== "string") throw new Fail("shape");
    place = { station: null, forecast: point.forecastHourly };
    stations = typeof point.observationStations === "string" ? point.observationStations : "";
  }

  const known = place;
  const observe = async (): Promise<Json | null> => {
    if (!known.station) {
      if (!stations) return null;
      const list = new URL(stations);
      list.searchParams.set("limit", "1");
      const id = (await json(list.href)).features?.[0]?.id;
      if (typeof id !== "string") return null;
      known.station = id;
      store.write(name, known, 86400);
    }
    return (await json(`${known.station}/observations/latest`)).properties ?? null;
  };
  const [seen, ahead] = await Promise.allSettled([observe(), json(known.forecast)]);

  // An old report says little about now.
  const report = seen.status === "fulfilled" ? seen.value : null;
  const age = report ? now - Date.parse(report.timestamp) / 1000 : Infinity;
  const observed = age < 2 * 3600 ? report : null;
  const periods: Json[] = ahead.status === "fulfilled" ? (ahead.value.properties?.periods ?? []) : [];
  const period = periods.find((p) => Date.parse(p.endTime) / 1000 > now) ?? null;
  if (!observed && !period) {
    const why = ahead.status === "rejected" ? ahead.reason : seen.status === "rejected" ? seen.reason : null;
    throw why ?? new Fail("no current data");
  }
  return fromNws(observed, period);
}

/** Observed values first. The forecast hour fills whatever the station left empty. */
function fromNws(observed: Json | null, period: Json | null): Conditions {
  const temp = celsius(observed?.temperature) ?? forecastTemp(period);
  if (temp === null) throw new Fail("no temperature");

  const wind = speed(observed?.windSpeed) ?? forecastWind(period) ?? 0;
  const dir = finite(observed?.windDirection?.value) ?? compass(period?.windDirection) ?? 0;

  const seen = observed ? skyFromStation(observed) : null;
  const sky = seen ?? skyFromForecast(period);
  if (!sky) throw new Fail("no conditions");
  const cloud = sky.cloud ?? skyFromForecast(period)?.cloud ?? (sky.code === null ? 0 : 100);
  return { code: sky.code ?? fromCloud(cloud), temp, wind, dir, cloud };
}

/** A null code means no weather to speak of: the cloud cover decides. */
type Look = { code: number | null; cloud: number | null };

const AMOUNTS: Record<string, number> = { SKC: 0, CLR: 0, FEW: 19, SCT: 44, BKN: 75, OVC: 100, VV: 100 };

function skyFromStation(observed: Json): Look | null {
  const present: Json[] = Array.isArray(observed.presentWeather) ? observed.presentWeather : [];
  const near = present.filter((p) => p?.modifier !== "in_vicinity" && p?.inVicinity !== true);
  // "Rain and Thunderstorm in Vicinity": only what is here counts.
  const text = String(observed.textDescription ?? "")
    .split(/ and |, /)
    .filter((part) => !/vicinity/i.test(part))
    .join(" ");
  const words = [text, ...near.map((p) => `${p.intensity ?? ""} ${p.modifier ?? ""} ${p.weather ?? ""}`)].join(" ");

  const layers: Json[] = Array.isArray(observed.cloudLayers) ? observed.cloudLayers : [];
  const amounts = layers.map((l) => AMOUNTS[l?.amount]).filter((n) => n !== undefined);
  const cloud = amounts.length ? Math.max(...amounts) : cloudFromWords(text);

  const code = codeFromWords(words);
  return code === null && cloud === null ? null : { code, cloud };
}

function skyFromForecast(period: Json | null): Look | null {
  if (!period) return null;
  const text = String(period.shortForecast ?? "");
  const chance = finite(period.probabilityOfPrecipitation?.value) ?? 0;
  let code = codeFromWords(text);
  // "Chance Rain" at low odds is a cloudy hour, not a wet one. Fog is not a matter of odds.
  if (code !== null && code !== 45 && /chance/i.test(text) && chance < 50) return { code: null, cloud: 75 };
  const cloud = cloudFromWords(text);
  return code === null && cloud === null ? null : { code, cloud };
}

/** Station text, present weather values and forecast phrases, to a WMO code. */
function codeFromWords(words: string): number | null {
  const w = words.toLowerCase().replace(/_/g, " ");
  const grade = (light: number, plain: number, heavy: number) =>
    /heavy|blizzard/.test(w) ? heavy : /light/.test(w) ? light : plain;
  if (/thunder|tornado|funnel|squall|hurricane|tropical storm/.test(w)) return 95;
  if (/snow|sleet|ice pellets|ice crystals|blizzard|flurries|wintry/.test(w)) return grade(71, 73, 75);
  if (/freezing (rain|drizzle)|freezing (light |heavy )?(rain|drizzle)/.test(w)) return grade(66, 66, 67);
  if (/drizzle/.test(w) && !/\brain\b/.test(w)) return grade(51, 53, 55);
  if (/rain|shower|hail/.test(w)) return grade(61, 63, 65);
  if (/fog|mist/.test(w)) return 45;
  return null;
}

function cloudFromWords(words: string): number | null {
  const w = words.toLowerCase();
  if (/mostly cloudy/.test(w)) return 75;
  if (/partly (cloudy|sunny)/.test(w)) return 50;
  if (/mostly (clear|sunny)|a few clouds/.test(w)) return 20;
  if (/overcast|cloudy/.test(w)) return 100;
  if (/clear|sunny|fair/.test(w)) return 0;
  return null;
}

/** An observation quantity: {value, unitCode}, value often null. */
function celsius(q: Json | undefined): number | null {
  const v = finite(q?.value);
  if (v === null) return null;
  return String(q?.unitCode).endsWith("degF") ? round(((v - 32) * 5) / 9) : round(v);
}

function speed(q: Json | undefined): number | null {
  const v = finite(q?.value);
  if (v === null) return null;
  return String(q?.unitCode).includes("km_h") ? round(v / 3.6) : round(v);
}

function forecastTemp(period: Json | null): number | null {
  const v = finite(period?.temperature);
  if (v === null) return null;
  return period?.temperatureUnit === "F" ? round(((v - 32) * 5) / 9) : v;
}

/** "5 mph" or "5 to 10 mph". The upper figure is used. */
function forecastWind(period: Json | null): number | null {
  const numbers = String(period?.windSpeed ?? "").match(/\d+/g);
  return numbers ? round(Number(numbers[numbers.length - 1]) * 0.44704) : null;
}

const POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

function compass(name: unknown): number | null {
  const i = POINTS.indexOf(String(name));
  return i < 0 ? null : i * 22.5;
}

const round = (v: number) => Math.round(v * 100) / 100;

// ---- MET Norway ----

interface Hour extends Omit<Conditions, "code"> {
  time: number;
  symbol: string;
}

/** What is kept from one MET answer, so it is not asked again before it expires. */
interface Kept {
  expires: number;
  modified: string | null;
  hours: Hour[];
}

export async function readMet(at: At, base: string, store: Store, now: number): Promise<Conditions> {
  const origin = new URL(base).origin;
  const name = `met-series/${at[0]},${at[1]}`;
  let kept = await store.read<Kept>(name);

  if (!kept || now >= kept.expires) {
    const headers: Record<string, string> = { "User-Agent": MET_AGENT, Accept: "application/json" };
    if (kept?.modified) headers["If-Modified-Since"] = kept.modified;
    // Coordinates are already rounded to 0.25 degrees, well within MET's four decimals.
    const link = `${base}/weatherapi/locationforecast/2.0/compact?lat=${at[0]}&lon=${at[1]}`;
    const res = await get(link, origin, AbortSignal.timeout(MET_BUDGET), headers);
    const until = Date.parse(res.headers.get("Expires") ?? "") / 1000;
    const expires = Number.isFinite(until) ? until : now + 900;
    if (res.status === 304 && kept) {
      await res.body?.cancel();
      kept = { ...kept, expires };
    } else if (res.ok) {
      const hours = series((await res.json()) as Json, now);
      kept = { expires, modified: res.headers.get("Last-Modified"), hours };
    } else {
      await res.body?.cancel();
      throw new Fail(`status ${res.status}`);
    }
    store.write(name, kept, 6 * 3600);
  }

  const hour = [...kept.hours].reverse().find((h) => h.time <= now) ?? kept.hours[0];
  if (!hour || Math.abs(now - hour.time) > 3 * 3600) throw new Fail("no current data");
  const { temp, wind, dir, cloud, symbol } = hour;
  return { code: codeFromSymbol(symbol) ?? fromCloud(cloud), temp, wind, dir, cloud };
}

/** The hours near now and the day after, with only the fields used. */
function series(data: Json, now: number): Hour[] {
  const hours: Hour[] = [];
  for (const entry of data.properties?.timeseries ?? []) {
    const time = Date.parse(entry?.time) / 1000;
    if (!(time > now - 7200)) continue;
    const d = entry.data?.instant?.details;
    const symbol = (entry.data?.next_1_hours ?? entry.data?.next_6_hours)?.summary?.symbol_code;
    const temp = finite(d?.air_temperature);
    if (temp === null || typeof symbol !== "string") continue;
    hours.push({
      time,
      symbol,
      temp,
      wind: finite(d.wind_speed) ?? 0,
      dir: finite(d.wind_from_direction) ?? 0,
      cloud: finite(d.cloud_area_fraction) ?? 0,
    });
    if (hours.length === 30) break;
  }
  if (!hours.length) throw new Fail("shape");
  return hours;
}

/** MET symbol codes, such as "lightrainshowersandthunder_day", to a WMO code. */
function codeFromSymbol(symbol: string): number | null {
  const s = symbol.split("_")[0];
  if (s.includes("thunder")) return 95;
  const shower = s.includes("showers");
  const grade = (light: number, plain: number, heavy: number) =>
    s.startsWith("light") ? light : s.startsWith("heavy") ? heavy : plain;
  if (s.includes("sleet") || s.includes("snow")) return shower ? grade(85, 85, 86) : grade(71, 73, 75);
  if (s.includes("rain")) return shower ? grade(80, 81, 82) : grade(61, 63, 65);
  return { clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3, fog: 45 }[s] ?? null;
}
