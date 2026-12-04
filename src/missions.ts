// Family missions API, behind /api/missions. Data lives in D1 (MISSIONS_DB) and photos in R2
// (MISSIONS_PHOTOS). Nothing about the family is in this repo, because the repo is public.
//
// Public
//   GET    /api/missions                     everyone, for the map (hidden stories left out)
//   GET    /api/missions/photo/:key          a photo from R2, cached forever (keys never repeat)
//
// One person (Bearer = that person's edit token, or the admin token)
//   GET    /api/missions/edit/:id            the full record, hidden story included
//   PUT    /api/missions/edit/:id            save the record and its areas in one batch
//   PUT    /api/missions/edit/:id/photo      body is the image (webp or jpeg, 2 MB max)
//   DELETE /api/missions/edit/:id/photo
//
// Admin (Bearer = MISSIONS_ADMIN_TOKEN secret)
//   GET    /api/missions/admin               everyone, with whether they have an edit link
//   POST   /api/missions/admin               { name } creates a person, returns their edit link token
//   POST   /api/missions/admin/:id/link      issues a new edit link token (the old one stops working)
//   DELETE /api/missions/admin/:id           deletes the person, their areas and photo
//
// Edit tokens are random 32-byte values. Only their SHA-256 is stored. Links carry the token in
// the URL fragment (/missions/edit#id.token) so it never reaches server logs or Referer headers.

// Minimal shapes for the bindings this file uses, so it needs no extra type packages.
interface D1Result<T> {
  results: T[];
}
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
}
interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}
interface R2ObjectBody {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}
interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(key: string, value: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export interface MissionsEnv {
  MISSIONS_DB?: D1Database;
  MISSIONS_PHOTOS?: R2Bucket;
  MISSIONS_ADMIN_TOKEN?: string;
}

interface MissionaryRow {
  id: string;
  name: string;
  title: string;
  mission: string;
  country: string;
  start_year: number | null;
  start_month: number | null;
  end_year: number | null;
  end_month: number | null;
  details: string;
  show_details: number;
  photo_key: string | null;
  lat: number | null;
  lng: number | null;
  edit_token_hash: string | null;
  updated_at: string;
}
interface AreaRow {
  missionary_id: string;
  seq: number;
  name: string;
  region: string;
  country: string;
  note: string;
  lat: number | null;
  lng: number | null;
}

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const LIMITS = { name: 80, mission: 120, country: 60, details: 4000, areas: 40, area: 80, region: 120, note: 160 };

export async function handleMissions(request: Request, env: MissionsEnv, path: string): Promise<Response> {
  const db = env.MISSIONS_DB;
  const photos = env.MISSIONS_PHOTOS;
  if (!db || !photos) return json({ ok: false, error: "not_configured" }, 503);

  const parts = path.replace(/^\/api\/missions\/?/, "").split("/").filter(Boolean);
  const method = request.method;

  try {
    if (parts.length === 0) {
      if (method !== "GET") return notAllowed("GET");
      return json({ ok: true, missionaries: await listPublic(db) }, 200, { "X-Robots-Tag": "noindex" });
    }

    if (parts[0] === "photo" && parts.length === 2) {
      if (method !== "GET") return notAllowed("GET");
      return servePhoto(photos, parts[1]);
    }

    if (parts[0] === "edit" && parts[1]) {
      const id = parts[1];
      const row = await db.prepare("SELECT * FROM missionaries WHERE id = ?").bind(id).first<MissionaryRow>();
      if (!row || !(await canEdit(request, env, row))) return json({ ok: false, error: "forbidden" }, 403);

      if (parts.length === 2) {
        if (method === "GET") return json({ ok: true, missionary: await full(db, row) });
        if (method === "PUT") return save(request, db, row);
        return notAllowed("GET, PUT");
      }
      if (parts.length === 3 && parts[2] === "photo") {
        if (method === "PUT") return putPhoto(request, db, photos, row);
        if (method === "DELETE") return deletePhoto(db, photos, row);
        return notAllowed("PUT, DELETE");
      }
    }

    if (parts[0] === "admin") {
      if (!(await isAdmin(request, env))) return json({ ok: false, error: "forbidden" }, 403);
      if (parts.length === 1) {
        if (method === "GET") return listAdmin(db);
        if (method === "POST") return create(request, db);
        return notAllowed("GET, POST");
      }
      const id = parts[1];
      if (parts.length === 3 && parts[2] === "link" && method === "POST") return newLink(db, id);
      if (parts.length === 2 && method === "DELETE") return remove(db, photos, id);
    }

    return json({ ok: false, error: "not_found" }, 404);
  } catch (err) {
    console.error("missions api failed", err);
    return json({ ok: false, error: "server_error" }, 500);
  }
}

// ---------- Reads ----------

async function areasFor(db: D1Database, ids?: string[]): Promise<Map<string, AreaRow[]>> {
  const sql = ids
    ? `SELECT * FROM areas WHERE missionary_id IN (${ids.map(() => "?").join(",")}) ORDER BY missionary_id, seq`
    : "SELECT * FROM areas ORDER BY missionary_id, seq";
  const stmt = ids ? db.prepare(sql).bind(...ids) : db.prepare(sql);
  const { results } = await stmt.all<AreaRow>();
  const map = new Map<string, AreaRow[]>();
  for (const a of results) map.set(a.missionary_id, [...(map.get(a.missionary_id) ?? []), a]);
  return map;
}

function shape(row: MissionaryRow, areas: AreaRow[], includeHidden: boolean) {
  const points = areas.filter((a) => a.lat !== null && a.lng !== null);
  // No home city picked: center the pin on the areas so the person still shows on the map.
  const lat = row.lat ?? (points.length ? points.reduce((s, a) => s + a.lat!, 0) / points.length : null);
  const lng = row.lng ?? (points.length ? points.reduce((s, a) => s + a.lng!, 0) / points.length : null);
  const showDetails = row.show_details === 1;
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    mission: row.mission,
    country: row.country,
    start: { year: row.start_year, month: row.start_month },
    end: { year: row.end_year, month: row.end_month },
    details: includeHidden || showDetails ? row.details || null : null,
    showDetails,
    photo: row.photo_key ? `/api/missions/photo/${encodeURIComponent(row.photo_key)}` : null,
    home: row.lat !== null && row.lng !== null ? { lat: row.lat, lng: row.lng } : null,
    lat,
    lng,
    areas: areas.map((a) => ({ name: a.name, region: a.region, country: a.country, note: a.note, lat: a.lat, lng: a.lng })),
  };
}

async function listPublic(db: D1Database) {
  const { results } = await db.prepare("SELECT * FROM missionaries ORDER BY start_year IS NULL, start_year, name").all<MissionaryRow>();
  const areas = await areasFor(db);
  return results.map((r) => shape(r, areas.get(r.id) ?? [], false));
}

async function full(db: D1Database, row: MissionaryRow) {
  const areas = await areasFor(db, [row.id]);
  return shape(row, areas.get(row.id) ?? [], true);
}

async function servePhoto(photos: R2Bucket, rawKey: string): Promise<Response> {
  const key = decodeURIComponent(rawKey);
  if (!/^[a-z0-9-]+\.(webp|jpg)$/.test(key)) return json({ ok: false, error: "not_found" }, 404);
  const obj = await photos.get(key);
  if (!obj) return json({ ok: false, error: "not_found" }, 404);
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "image/webp",
      // Every upload gets a new key, so a cached photo is never stale.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Robots-Tag": "noindex",
    },
  });
}

// ---------- Writes ----------

async function save(request: Request, db: D1Database, row: MissionaryRow): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  const problems: string[] = [];
  const name = text(body.name, LIMITS.name);
  if (!name) problems.push("name");
  const title = text(body.title, 10);
  if (!["", "Elder", "Sister"].includes(title)) problems.push("title");
  const mission = text(body.mission, LIMITS.mission);
  const country = text(body.country, LIMITS.country);
  const details = text(body.details, LIMITS.details, true);
  const showDetails = body.showDetails === false ? 0 : 1;

  const date = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
  const start = date(body.start);
  const end = date(body.end);
  const startYear = int(start.year, 1900, 2100);
  const startMonth = int(start.month, 1, 12);
  const endYear = int(end.year, 1900, 2100);
  const endMonth = int(end.month, 1, 12);
  if (startYear && endYear && endYear < startYear) problems.push("end");

  const home = date(body.home);
  const homeLat = coord(home.lat, 90);
  const homeLng = coord(home.lng, 180);

  const rawAreas = Array.isArray(body.areas) ? body.areas : [];
  if (rawAreas.length > LIMITS.areas) problems.push("areas");
  const areas = rawAreas.slice(0, LIMITS.areas).map((raw, i) => {
    const a = date(raw);
    const areaName = text(a.name, LIMITS.area);
    if (!areaName) problems.push(`areas.${i}`);
    return {
      name: areaName,
      region: text(a.region, LIMITS.region),
      country: text(a.country, LIMITS.country),
      note: text(a.note, LIMITS.note),
      lat: coord(a.lat, 90),
      lng: coord(a.lng, 180),
    };
  });

  if (problems.length) return json({ ok: false, error: "invalid", fields: problems }, 400);

  await db.batch([
    db
      .prepare(
        `UPDATE missionaries SET name = ?, title = ?, mission = ?, country = ?, start_year = ?, start_month = ?,
         end_year = ?, end_month = ?, details = ?, show_details = ?, lat = ?, lng = ?, updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(name, title, mission, country, startYear, startMonth, endYear, endMonth, details, showDetails,
        homeLat !== null && homeLng !== null ? homeLat : null, homeLat !== null && homeLng !== null ? homeLng : null, row.id),
    db.prepare("DELETE FROM areas WHERE missionary_id = ?").bind(row.id),
    ...areas.map((a, i) =>
      db
        .prepare("INSERT INTO areas (missionary_id, seq, name, region, country, note, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(row.id, i + 1, a.name, a.region, a.country, a.note, a.lat !== null && a.lng !== null ? a.lat : null, a.lat !== null && a.lng !== null ? a.lng : null),
    ),
  ]);

  const updated = await db.prepare("SELECT * FROM missionaries WHERE id = ?").bind(row.id).first<MissionaryRow>();
  return json({ ok: true, missionary: await full(db, updated!) });
}

async function putPhoto(request: Request, db: D1Database, photos: R2Bucket, row: MissionaryRow): Promise<Response> {
  const type = (request.headers.get("Content-Type") ?? "").split(";")[0].trim();
  const ext = type === "image/webp" ? "webp" : type === "image/jpeg" ? "jpg" : null;
  if (!ext) return json({ ok: false, error: "unsupported_type" }, 415);
  const declared = Number(request.headers.get("Content-Length") ?? "0");
  if (declared > MAX_PHOTO_BYTES) return json({ ok: false, error: "too_large" }, 413);

  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) return json({ ok: false, error: "too_large" }, 413);
  // Check the file really is what it claims, not just the header.
  const head = new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength));
  const isWebp = ext === "webp" && ascii(head, 0, 4) === "RIFF" && ascii(head, 8, 12) === "WEBP";
  const isJpeg = ext === "jpg" && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isWebp && !isJpeg) return json({ ok: false, error: "unsupported_type" }, 415);

  const key = `${row.id}-${token(9).toLowerCase().replace(/[^a-z0-9]/g, "")}.${ext}`;
  await photos.put(key, bytes, { httpMetadata: { contentType: type } });
  await db.prepare("UPDATE missionaries SET photo_key = ?, updated_at = datetime('now') WHERE id = ?").bind(key, row.id).run();
  if (row.photo_key) await photos.delete(row.photo_key);
  return json({ ok: true, photo: `/api/missions/photo/${key}` });
}

async function deletePhoto(db: D1Database, photos: R2Bucket, row: MissionaryRow): Promise<Response> {
  await db.prepare("UPDATE missionaries SET photo_key = NULL, updated_at = datetime('now') WHERE id = ?").bind(row.id).run();
  if (row.photo_key) await photos.delete(row.photo_key);
  return json({ ok: true });
}

// ---------- Admin ----------

async function listAdmin(db: D1Database): Promise<Response> {
  const { results } = await db.prepare("SELECT * FROM missionaries ORDER BY name").all<MissionaryRow>();
  const areas = await areasFor(db);
  return json({
    ok: true,
    missionaries: results.map((r) => ({
      ...shape(r, areas.get(r.id) ?? [], true),
      hasLink: r.edit_token_hash !== null,
      updatedAt: r.updated_at,
    })),
  });
}

async function create(request: Request, db: D1Database): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const name = text(body.name, LIMITS.name);
  if (!name) return json({ ok: false, error: "invalid", fields: ["name"] }, 400);

  const base = slug(name) || "missionary";
  let id = base;
  for (let n = 2; await db.prepare("SELECT 1 FROM missionaries WHERE id = ?").bind(id).first(); n++) id = `${base}-${n}`;

  const secret = token(32);
  await db.prepare("INSERT INTO missionaries (id, name, edit_token_hash) VALUES (?, ?, ?)").bind(id, name, await sha256(secret)).run();
  return json({ ok: true, id, token: secret }, 201);
}

async function newLink(db: D1Database, id: string): Promise<Response> {
  const secret = token(32);
  const res = await db.prepare("UPDATE missionaries SET edit_token_hash = ? WHERE id = ? RETURNING id").bind(await sha256(secret), id).first();
  if (!res) return json({ ok: false, error: "not_found" }, 404);
  return json({ ok: true, id, token: secret });
}

async function remove(db: D1Database, photos: R2Bucket, id: string): Promise<Response> {
  const row = await db.prepare("SELECT photo_key FROM missionaries WHERE id = ?").bind(id).first<{ photo_key: string | null }>();
  if (!row) return json({ ok: false, error: "not_found" }, 404);
  await db.batch([
    db.prepare("DELETE FROM areas WHERE missionary_id = ?").bind(id),
    db.prepare("DELETE FROM missionaries WHERE id = ?").bind(id),
  ]);
  if (row.photo_key) await photos.delete(row.photo_key);
  return json({ ok: true });
}

// ---------- Auth ----------

function bearer(request: Request): string {
  const header = request.headers.get("Authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

async function isAdmin(request: Request, env: MissionsEnv): Promise<boolean> {
  const given = bearer(request);
  if (!given || !env.MISSIONS_ADMIN_TOKEN || env.MISSIONS_ADMIN_TOKEN.length < 24) return false;
  // Compare hashes so the comparison time doesn't depend on how much of the token matched.
  return (await sha256(given)) === (await sha256(env.MISSIONS_ADMIN_TOKEN));
}

async function canEdit(request: Request, env: MissionsEnv, row: MissionaryRow): Promise<boolean> {
  const given = bearer(request);
  if (!given) return false;
  if (row.edit_token_hash && (await sha256(given)) === row.edit_token_hash) return true;
  return isAdmin(request, env);
}

// ---------- Helpers ----------

function text(value: unknown, max: number, multiline = false): string {
  if (typeof value !== "string") return "";
  let out = value.replace(/\r\n?/g, "\n").trim();
  if (!multiline) out = out.replace(/\s+/g, " ");
  return out.slice(0, max);
}
function int(value: unknown, min: number, max: number): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max ? n : null;
}
function coord(value: unknown, limit: number): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= limit ? Math.round(n * 1e5) / 1e5 : null;
}
function slug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
function token(bytes: number): string {
  const buf = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...buf)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function ascii(bytes: Uint8Array, from: number, to: number): string {
  return String.fromCharCode(...bytes.slice(from, to));
}
function notAllowed(allow: string): Response {
  return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: allow });
}
function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
