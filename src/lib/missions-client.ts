// Browser helpers shared by the family missions pages.

export interface Area {
  name: string;
  region: string;
  country: string;
  note: string;
  lat: number | null;
  lng: number | null;
}
export interface Missionary {
  id: string;
  name: string;
  title: string;
  mission: string;
  country: string;
  start: { year: number | null; month: number | null };
  end: { year: number | null; month: number | null };
  details: string | null;
  showDetails: boolean;
  photo: string | null;
  home: { lat: number; lng: number } | null;
  lat: number | null;
  lng: number | null;
  areas: Area[];
}
export interface AdminMissionary extends Missionary {
  hasLink: boolean;
  updatedAt: string;
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Every piece of user text goes in through textContent, never innerHTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function when(d: { year: number | null; month: number | null }) {
  return !d.year ? "" : d.month ? `${MONTHS[d.month - 1]} ${d.year}` : String(d.year);
}
export function years(m: Pick<Missionary, "start" | "end">) {
  const a = when(m.start);
  const b = when(m.end);
  return a && b ? `${a} to ${b}` : a || b;
}
export function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
export const surname = (name: string) => name.trim().split(/\s+/).pop() ?? name;
export const badgeText = (m: Pick<Missionary, "title" | "name">) => (m.title ? `${m.title} ${surname(m.name)}` : m.name);

/** Postage stamp: perforated edge, photo if there is one, initials otherwise. */
export function stamp(m: Pick<Missionary, "name" | "photo">, ink: string, cls: string) {
  const box = el("span", cls);
  box.style.setProperty("--ink-c", ink);
  box.setAttribute("aria-hidden", "true");
  const face = el("span", "stamp-face");
  if (m.photo) {
    const img = el("img");
    img.src = m.photo;
    img.alt = "";
    img.loading = "lazy";
    img.addEventListener("error", () => img.replaceWith(el("span", "stamp-initials", initials(m.name))));
    face.append(img);
  } else face.append(el("span", "stamp-initials", initials(m.name || "?")));
  box.append(face);
  return box;
}

/** Calls the missions API. Throws an Error whose message is the API's error code. */
export async function api<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
  const res = await fetch(path, { ...init, headers });
  let data: { ok?: boolean; error?: string; fields?: string[] } & Record<string, unknown> = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok || !data.ok) {
    const err = new Error(data.error ?? `http_${res.status}`) as Error & { fields?: string[] };
    err.fields = data.fields;
    throw err;
  }
  return data as T;
}

// ---------- Place search ----------

export interface Place {
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  label: string;
}

/**
 * Search-as-you-type place lookup through Photon (photon.komoot.io), which is built for
 * autocomplete. Nominatim's policy forbids that use, so it isn't used here.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "6");
  url.searchParams.set("lang", "en");
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`places_${res.status}`);
  const data = (await res.json()) as {
    features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[];
  };
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of data.features) {
    const p = f.properties;
    const name = p.name ?? p.city ?? p.town ?? p.village ?? p.county ?? p.state;
    if (!name) continue;
    const region = [p.city !== name ? p.city : "", p.state ?? p.county ?? ""].filter(Boolean)[0] ?? "";
    const country = p.country ?? "";
    const label = [name, region, country].filter(Boolean).join(", ");
    if (seen.has(label)) continue;
    seen.add(label);
    const [lng, lat] = f.geometry.coordinates;
    out.push({ name, region, country, lat, lng, label });
  }
  return out;
}

/**
 * Wires an input to a suggestion list (ARIA combobox with a listbox popup).
 * Calls onPick with the chosen place. Typing without picking leaves coordinates to the caller.
 */
export function placeCombobox(input: HTMLInputElement, onPick: (p: Place) => void) {
  const wrap = el("div", "combo");
  input.replaceWith(wrap);
  const list = el("ul", "combo-list");
  list.id = `${input.id || "place"}-list-${Math.random().toString(36).slice(2, 7)}`;
  list.setAttribute("role", "listbox");
  list.hidden = true;
  wrap.append(input, list);

  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", list.id);
  input.autocomplete = "off";

  let items: Place[] = [];
  let active = -1;
  let timer = 0;
  let ctrl: AbortController | null = null;

  const close = () => {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  };
  const highlight = (i: number) => {
    active = i;
    [...list.children].forEach((li, n) => li.setAttribute("aria-selected", String(n === i)));
    if (i >= 0) input.setAttribute("aria-activedescendant", `${list.id}-${i}`);
  };
  const pick = (i: number) => {
    const p = items[i];
    if (!p) return;
    close();
    onPick(p);
  };
  const render = () => {
    list.replaceChildren(
      ...items.map((p, i) => {
        const li = el("li", "combo-item");
        li.id = `${list.id}-${i}`;
        li.setAttribute("role", "option");
        li.append(el("span", "combo-name", p.name), el("span", "combo-where", [p.region, p.country].filter(Boolean).join(", ")));
        li.addEventListener("mousedown", (e) => {
          e.preventDefault();
          pick(i);
        });
        return li;
      }),
    );
    list.hidden = items.length === 0;
    input.setAttribute("aria-expanded", String(items.length > 0));
    highlight(-1);
  };

  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 3) {
      items = [];
      render();
      return;
    }
    timer = window.setTimeout(async () => {
      ctrl?.abort();
      ctrl = new AbortController();
      try {
        items = await searchPlaces(q, ctrl.signal);
        render();
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.warn(err);
      }
    }, 300);
  });
  input.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      highlight((active + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      highlight((active - 1 + items.length) % items.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") close();
  });
  input.addEventListener("blur", () => window.setTimeout(close, 120));
  return wrap;
}

// ---------- Photos ----------

/** Crops to the stamp shape (6:7), scales to 480 wide, and encodes WebP (JPEG where WebP isn't supported). */
export async function preparePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const W = 480;
  const H = 560;
  const scale = Math.max(W / bitmap.width, H / bitmap.height);
  const sw = W / scale;
  const sh = H / scale;
  // Faces sit in the upper part of most portraits, so bias the crop up a little.
  const sx = (bitmap.width - sw) / 2;
  const sy = Math.max(0, Math.min(bitmap.height - sh, (bitmap.height - sh) * 0.35));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.getContext("2d")!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, W, H);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.85));
  const webp = await encode("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg");
  if (!jpeg) throw new Error("encode_failed");
  return jpeg;
}
