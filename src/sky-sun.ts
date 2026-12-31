// Sunrise and sunset from latitude, longitude and date, with the NOAA solar position equations
// (the ones behind the NOAA Solar Calculator, after Meeus). No service is involved.
// All times are UTC instants, so no time zone is needed: "today" is the local solar day at the longitude.

const RAD = Math.PI / 180;
const DAY = 86400;
/** The sun's center this far from straight up is sunrise or sunset: refraction plus the sun's radius. */
const ZENITH = 90.833;

/** Declination (radians) and equation of time (minutes) at an epoch time in seconds. */
function position(time: number): { dec: number; eq: number } {
  const t = (time / DAY + 2440587.5 - 2451545) / 36525;
  const l0 = ((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) * RAD;
  const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const center =
    Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * RAD;
  const lambda = l0 + (center - 0.00569 - 0.00478 * Math.sin(omega)) * RAD;
  const mean = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const tilt = (mean + 0.00256 * Math.cos(omega)) * RAD;
  const y = Math.tan(tilt / 2) ** 2;
  const eq =
    (4 / RAD) *
    (y * Math.sin(2 * l0) -
      2 * e * Math.sin(m) +
      4 * e * y * Math.sin(m) * Math.cos(2 * l0) -
      0.5 * y * y * Math.sin(4 * l0) -
      1.25 * e * e * Math.sin(2 * m));
  return { dec: Math.asin(Math.sin(tilt) * Math.sin(lambda)), eq };
}

/** Cosine of the hour angle at sunrise. Above 1 the sun never rises, below -1 it never sets. */
function hourCos(lat: number, dec: number): number {
  return Math.cos(ZENITH * RAD) / (Math.cos(lat * RAD) * Math.cos(dec)) - Math.tan(lat * RAD) * Math.tan(dec);
}

/** Sunrise (side -1) or sunset (side 1) for the day starting at `midnight` UTC. Null near the poles. */
function event(midnight: number, lat: number, lon: number, side: -1 | 1): number | null {
  // Start at solar noon, then work the position out again at the answer.
  let time = midnight + (720 - 4 * lon) * 60;
  for (let pass = 0; pass < 3; pass++) {
    const { dec, eq } = position(time);
    const cos = hourCos(lat, dec);
    if (!(Math.abs(cos) <= 1)) return null;
    time = midnight + (720 - 4 * lon - eq + (side * 4 * Math.acos(cos)) / RAD) * 60;
  }
  return Math.round(time);
}

/**
 * [sunrise, sunset] in epoch seconds for yesterday, today and tomorrow. Null if any of them has polar
 * day or night: the page works those out from the coordinates.
 */
export function sunTimes(now: number, lat: number, lon: number): [number, number][] | null {
  // 240 seconds of mean solar time per degree of longitude.
  const today = Math.floor((now + lon * 240) / DAY) * DAY;
  const pairs: [number, number][] = [];
  for (const offset of [-1, 0, 1]) {
    const rise = event(today + offset * DAY, lat, lon, -1);
    const set = event(today + offset * DAY, lat, lon, 1);
    if (rise === null || set === null) return null;
    pairs.push([rise, set]);
  }
  return pairs;
}

/** Whether the sun is up, including under polar day. */
export function isUp(now: number, lat: number, lon: number, sun: [number, number][] | null): boolean {
  if (sun) return sun.some(([rise, set]) => now >= rise && now < set);
  const { dec, eq } = position(now);
  const hour = ((((now % DAY) / 60 + eq + 4 * lon) / 4 - 180) % 360) * RAD;
  return Math.cos(hour) > hourCos(lat, dec);
}
