// GET /api/missions
//
// Family missions data for the unlinked /missions page. The source is a Google Sheet with
// two clean tabs (Missionaries, Areas), each published to the web as CSV. The data never
// goes into this repo, because the repo is public.
//
// Set MISSIONS_PEOPLE_CSV and MISSIONS_AREAS_CSV as secrets (not vars) so a deploy from
// wrangler.jsonc doesn't wipe them. Upstream fetches are cached at the edge for 5 minutes,
// so sheet edits show up without a deploy.

export interface MissionsEnv {
  MISSIONS_PEOPLE_CSV?: string;
  MISSIONS_AREAS_CSV?: string;
}

type Row = Record<string, string>;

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
  /** "Elder" or "Sister" for the name tag. Empty when not set in the sheet. */
  title: string;
  mission: string;
  country: string;
  start: { year: number | null; month: number | null };
  end: { year: number | null; month: number | null };
  details: string | null;
  photo: string | null;
  lat: number | null;
  lng: number | null;
  areas: Area[];
}

const CACHE_SECONDS = 300;

export async function handleMissions(request: Request, env: MissionsEnv): Promise<Response> {
  if (request.method !== "GET") return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "GET" });
  if (!env.MISSIONS_PEOPLE_CSV || !env.MISSIONS_AREAS_CSV) return json({ ok: false, error: "not_configured" }, 503);

  let people: Row[];
  let areas: Row[];
  try {
    [people, areas] = await Promise.all([fetchCsv(env.MISSIONS_PEOPLE_CSV), fetchCsv(env.MISSIONS_AREAS_CSV)]);
  } catch (err) {
    console.error("missions fetch failed", err);
    return json({ ok: false, error: "upstream_failed" }, 502);
  }

  const areasById = new Map<string, { seq: number; area: Area }[]>();
  for (const row of areas) {
    const id = row.missionary_id?.trim();
    const name = row.area?.trim();
    if (!id || !name) continue;
    const list = areasById.get(id) ?? [];
    list.push({
      seq: num(row.seq) ?? list.length + 1,
      area: {
        name,
        region: row.region?.trim() ?? "",
        country: row.country?.trim() ?? "",
        note: row.note?.trim() ?? "",
        lat: num(row.lat),
        lng: num(row.lng),
      },
    });
    areasById.set(id, list);
  }

  const missionaries: Missionary[] = people
    .filter((row) => row.id?.trim() && row.name?.trim())
    .map((row) => {
      const id = row.id.trim();
      return {
        id,
        name: row.name.trim(),
        title: row.badge_title?.trim() ?? "",
        mission: row.mission?.trim() ?? "",
        country: row.country?.trim() ?? "",
        start: { year: num(row.start_year), month: num(row.start_month) },
        end: { year: num(row.end_year), month: num(row.end_month) },
        details: isTrue(row.show_details) && row.details?.trim() ? row.details.trim() : null,
        photo: photoUrl(row.photo_url),
        lat: num(row.mission_lat),
        lng: num(row.mission_lng),
        areas: (areasById.get(id) ?? []).sort((a, b) => a.seq - b.seq).map((a) => a.area),
      };
    });

  return json({ ok: true, missionaries }, 200, {
    "Cache-Control": `public, max-age=60, s-maxage=${CACHE_SECONDS}`,
    "X-Robots-Tag": "noindex",
  });
}

async function fetchCsv(url: string): Promise<Row[]> {
  const res = await fetch(url, { cf: { cacheTtl: CACHE_SECONDS, cacheEverything: true } } as RequestInit);
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return toRows(parseCsv(await res.text()));
}

// RFC 4180: quoted fields, doubled quotes, and line breaks inside quotes.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

// Keyed by header name, so reordering or adding sheet columns doesn't break anything.
function toRows(table: string[][]): Row[] {
  const [header, ...body] = table;
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return body
    .filter((cells) => cells.some((c) => c.trim()))
    .map((cells) => Object.fromEntries(keys.map((k, i) => [k, cells[i] ?? ""])));
}

function num(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function isTrue(value: string | undefined): boolean {
  return /^(true|yes|y|1)$/i.test(value?.trim() ?? "");
}

// Only https images. Google Drive share links become a thumbnail URL that renders in <img>,
// since form uploads land in Drive. The file still has to be shared as "anyone with the link".
export function photoUrl(value: string | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.hostname === "drive.google.com") {
    const id = url.pathname.match(/\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get("id");
    return id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w400` : null;
  }
  return url.href;
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
