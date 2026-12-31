// Writes the small print-texture tiles in public/textures. Seeded, so reruns match.
// Run: node scripts/make-grain.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";

let seed = 7;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Indexed PNG, 4 bits per pixel. palette: [r, g, b, alpha] entries, up to 16.
function png(name, w, h, palette, px) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([4, 3, 0, 0, 0], 8);
  const stride = Math.ceil(w / 2) + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) raw[y * stride + 1 + (x >> 1)] |= px[y * w + x] << (x & 1 ? 0 : 4);
  const file = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("PLTE", Buffer.from(palette.flatMap((c) => c.slice(0, 3)))),
    chunk("tRNS", Buffer.from(palette.map((c) => c[3]))),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  writeFileSync(`public/textures/${name}.png`, file);
  console.log(name, `${w}x${h}`, file.length, "bytes");
}

const CLEAR = [0, 0, 0, 0];
const light = (a) => [255, 204, 140, a];
const dark = (a) => [150, 36, 6, a];

// Stipple: single pixel specks, with a few 2px flecks. weights are cumulative shares per palette index.
function speckle(name, size, palette, shares, flecks) {
  const px = new Uint8Array(size * size);
  for (let i = 0; i < px.length; i++) {
    let r = rnd();
    for (let c = 0; c < shares.length; c++) {
      if (r < shares[c]) { px[i] = c + 1; break; }
      r -= shares[c];
    }
  }
  for (let n = 0; n < flecks; n++) {
    const x = (rnd() * size) | 0;
    const y = (rnd() * size) | 0;
    const c = 1 + ((rnd() * shares.length) | 0);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) px[((y + dy) % size) * size + ((x + dx) % size)] = c;
  }
  png(name, size, size, palette, px);
}

mkdirSync("public/textures", { recursive: true });

// For the colored bands: light and dark in about equal weight, so the color holds.
speckle("speckle", 256, [CLEAR, light(125), light(60), dark(100), dark(55)], [0.045, 0.09, 0.05, 0.09], 160);
// For teal behind cream text: mostly dark, so text contrast never drops.
speckle("speckle-teal", 256, [CLEAR, light(38), [6, 16, 34, 110], [6, 16, 34, 60]], [0.05, 0.12, 0.16], 90);
// Cream page: sparse, faint flecks.
speckle("paper", 256, [CLEAR, [120, 92, 52, 60], [120, 92, 52, 30], [255, 253, 246, 150]], [0.015, 0.06, 0.05], 50);

// Brush: long horizontal bristle marks. Each stroke fades in and out and wraps around the tile.
{
  const w = 1024, h = 96;
  const v = new Float32Array(w * h);
  for (let n = 0; n < 900; n++) {
    const y = (rnd() * h) | 0, x = (rnd() * w) | 0;
    const len = 40 + rnd() * 260;
    const amp = (rnd() < 0.5 ? -1 : 1) * (0.4 + rnd() * 0.6);
    for (let i = 0; i < len; i++) if (rnd() > 0.12) v[y * w + ((x + i) % w)] += amp * Math.sin((Math.PI * i) / len);
  }
  const px = new Uint8Array(w * h);
  for (let i = 0; i < px.length; i++) {
    const a = v[i];
    px[i] = a > 0.7 ? 1 : a > 0.25 ? 2 : a < -0.7 ? 3 : a < -0.25 ? 4 : 0;
  }
  png("brush", w, h, [CLEAR, light(56), light(26), dark(48), dark(24)], px);
}

// Fibrous edge masks: opaque on the inner side, breaking up into fibres toward the outer side.
for (const [name, flip] of [["edge-top", false], ["edge-bottom", true]]) {
  const w = 512, h = 12;
  const px = new Uint8Array(w * h);
  let drift = 0;
  const reach = Array.from({ length: w }, () => {
    drift = drift * 0.7 + (rnd() - 0.5) * 2;
    return 4 + drift + (rnd() < 0.05 ? -2 : 0);
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = y - reach[x] + (rnd() - 0.5) * 4; // depth inside the band
      const a = y === h - 1 ? 15 : Math.max(0, Math.min(15, Math.round((d / 7 + 0.45) * 15)));
      px[(flip ? h - 1 - y : y) * w + x] = a;
    }
  png(name, w, h, Array.from({ length: 16 }, (_, i) => [0, 0, 0, i * 17]), px);
}

// Flake: cream specks and short dashes that catch the light under the mouse (stripe hover sheen).
{
  const size = 256;
  const px = new Uint8Array(size * size);
  const dab = (x, y, w, h, c) => {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++) px[((y + dy) % size) * size + ((x + dx) % size)] = c;
  };
  for (let n = 0; n < 620; n++) dab((rnd() * size) | 0, (rnd() * size) | 0, 2, 2, rnd() < 0.4 ? 1 : 2);
  for (let n = 0; n < 130; n++) dab((rnd() * size) | 0, (rnd() * size) | 0, 6 + ((rnd() * 14) | 0), 2, rnd() < 0.3 ? 1 : 2);
  png("sheen", size, size, [CLEAR, [251, 246, 236, 255], [251, 246, 236, 150]], px);
}
