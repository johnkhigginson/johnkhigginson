// Live weather for the home hero. Fetches /api/sky once, hands the real sun times to sky-head.js,
// writes the small note and loads the drawing (weather-fx.ts) only when there is something to draw.
// ?weather=snow|rain|clouds|sun|wind|storm shows fixed weather without any fetch.
// On any failure the page stays as it is, with the estimated sunset.
import type { Sky, Weather } from "../sky";
import type { Scene } from "./weather-fx";

const root = document.documentElement;

const PREVIEWS: Record<string, [code: number, wind: number, dir: number]> = {
  snow: [73, 3, 290],
  rain: [63, 5, 260],
  clouds: [3, 2, 270],
  sun: [0, 2, 270],
  wind: [1, 14, 270],
  storm: [95, 8, 250],
};

const RAIN: Record<number, number> = {
  51: 0.35, 53: 0.35, 55: 0.35, 56: 0.35, 57: 0.35,
  61: 0.5, 66: 0.5, 80: 0.5, 63: 0.75, 81: 0.75, 65: 1, 67: 1, 82: 1,
};
const SNOW: Record<number, number> = { 71: 0.45, 77: 0.45, 85: 0.45, 73: 0.7, 75: 1, 86: 1 };

/** The weather code and wind as things to draw, plus the word for the note. Null if unknown. */
function read({ code, wind, dir }: Pick<Weather, "code" | "wind" | "dir">) {
  const scene: Scene = { sun: 0, haze: 0, fog: false, rain: 0, snow: 0, flash: false, wind: 0, lean: 0 };
  let word: string;
  if (code === 0 || code === 1) {
    scene.sun = 1;
    word = "Sunny";
  } else if (code === 2) {
    scene.sun = 1;
    scene.haze = 0.4;
    word = "Partly cloudy";
  } else if (code === 3) {
    scene.haze = 0.7;
    word = "Cloudy";
  } else if (code === 45 || code === 48) {
    scene.haze = 1;
    scene.fog = true;
    word = "Foggy";
  } else if (RAIN[code]) {
    scene.rain = RAIN[code];
    word = code < 60 ? "Drizzling" : "Raining";
  } else if (SNOW[code]) {
    scene.snow = SNOW[code];
    word = "Snowing";
  } else if (code === 95 || code === 96 || code === 97 || code === 99) {
    scene.rain = 1;
    scene.flash = true;
    word = "Thunderstorm";
  } else return null;
  if (wind >= 10 && code <= 3) word = "Windy";
  scene.wind = Math.max(0, Math.min(1, (wind - 4) / 12));
  // dir is where the wind comes from. Up to 20 degrees of slant, positive toward the right.
  const slant = (Math.min(20, wind * 2) * Math.PI) / 180;
  scene.lean = -Math.sin((dir * Math.PI) / 180) * Math.tan(slant);
  return { scene, word };
}

async function live(): Promise<{ wx: Weather; city: string | null; source: Sky["source"] } | null> {
  const abort = new AbortController();
  // The Worker gives the weather services up to 4.5 seconds in all.
  const timer = setTimeout(() => abort.abort(), 5500);
  try {
    const res = await fetch("/api/sky", { signal: abort.signal });
    const sky = (await res.json()) as Sky;
    // The place alone is still worth having: sunset stays right while the weather is down.
    if (sky.at) {
      const detail = { saved: Date.now(), at: sky.at, sun: sky.sun };
      try {
        sessionStorage.setItem("sky", JSON.stringify(detail));
      } catch {}
      document.dispatchEvent(new CustomEvent("sky", { detail }));
    }
    return sky.wx ? { wx: sky.wx, city: sky.city, source: sky.source } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function start(hero: HTMLElement) {
  const note = hero.querySelector<HTMLElement>(".sky-note");
  if (!note) return;
  const says = note.querySelector<HTMLElement>(".sky-says")!;
  const button = note.querySelector<HTMLButtonElement>(".sky-pause")!;

  const preview = new URLSearchParams(location.search).get("weather") ?? "";
  let city: string | null = null;
  // Set only for fetched weather, so a preview credits no one.
  let met = false;
  let found: ReturnType<typeof read>;
  if (Object.prototype.hasOwnProperty.call(PREVIEWS, preview)) {
    const [code, wind, dir] = PREVIEWS[preview];
    found = read({ code, wind, dir });
  } else {
    const now = await live();
    if (!now) return;
    city = now.city;
    met = now.source === "met";
    found = read(now.wx);
  }
  if (!found) return;
  const { scene, word } = found;

  const write = () => {
    // Clear at night, sunny by day, to match the page.
    const sky = word === "Sunny" && root.dataset.sky && root.dataset.sky !== "day" ? "Clear" : word;
    says.textContent = city ? `${sky} in ${city}` : sky;
  };
  write();
  note.hidden = false;
  // MET Norway's license asks for a credit. It sits in the footer (Base.astro).
  const credit = document.querySelector<HTMLElement>(".weather-credit");
  if (met && credit) credit.hidden = false;

  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const fx = connection?.saveData ? null : (await import("./weather-fx").catch(() => null))?.weatherFx(hero, scene);

  let paused = false;
  try {
    paused = sessionStorage.getItem("skyPause") === "1";
  } catch {}

  const controls = () => {
    button.hidden = !fx?.moving();
    button.textContent = paused ? "Play" : "Pause";
    button.setAttribute("aria-label", `${button.textContent} weather motion`);
  };
  const apply = () => {
    hero.classList.toggle("sky-paused", paused);
    fx?.pause(paused);
    controls();
  };
  apply();
  button.addEventListener("click", () => {
    paused = !paused;
    try {
      sessionStorage.setItem("skyPause", paused ? "1" : "0");
    } catch {}
    apply();
  });

  // Day and night can flip while the page is open, and motion settings can change.
  new MutationObserver(() => {
    write();
    controls();
  }).observe(root, { attributes: true, attributeFilter: ["data-sky"] });
  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", controls);
}

const hero = document.querySelector<HTMLElement>(".hero");
if (hero) start(hero);
