// Two bits of brushed paint that follow the mouse, on the shared pointer loop (pointer.ts):
// a short three-color ribbon behind a moving cursor, and a splash of flecks on a click.
// Loaded on the first real mouse move, so touch and reduced motion never fetch it.
import { hoverMotion } from "./hover";
import { paintLayer } from "./paint-layer";
import { add, wake, pointer, type Effect } from "./pointer";

/** Cursor speed (px/s) that starts laying paint. Ordinary movement clears it. */
const SPEED = 130;
const LIFE = 450;
const LENGTH = 220;
const POINTS = 28;
/** Width of each of the three lanes at the head. */
const LANE = 7;

const POOL = 48;
const BURST = 16;
const GRAVITY = 900;
const REST = 0.35;
const SHRINK = 0.25;
/** A click on any of these is for the page, not for paint. */
const CONTROLS =
  'a, button, input, textarea, select, label, summary, iframe, [role="button"], [contenteditable], [tabindex]:not(main), .card--still';

interface Point {
  x: number;
  y: number;
  t: number;
  /** First point of a new stroke. */
  start: boolean;
}

interface Fleck {
  live: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  turn: number;
  spin: number;
  color: number;
  age: number;
  /** Age when it landed, or 0 while it flies. */
  landed: number;
  /** Outline: x, y pairs. */
  shape: Float32Array;
}

export function paintFx() {
  const layer = paintLayer();
  const { ctx } = layer;
  let scrollX = window.scrollX;
  let scrollY = window.scrollY;

  // ---------- Trail ----------
  const points: Point[] = [];
  let lastX = NaN;
  let lastY = NaN;
  let lastT = 0;
  let broken = true;
  let muted = false;

  document.addEventListener("pointerover", (event) => {
    muted = !!(event.target as Element).closest?.("input, textarea, select, iframe, .card--still");
  });

  function sample(now: number) {
    if (!pointer.on) {
      lastT = 0;
      broken = true;
      return;
    }
    const x = pointer.x + scrollX;
    const y = pointer.y + scrollY;
    const span = now - lastT;
    const fresh = !lastT || span > 120;
    const dist = fresh ? 0 : Math.hypot(x - lastX, y - lastY);
    if (!fresh && !dist) return;
    if (fresh || dist > 200 || muted) broken = true;
    else if ((dist / Math.max(8, span)) * 1000 > SPEED) {
      if (broken || !points.length) points.push({ x: lastX, y: lastY, t: now, start: true });
      points.push({ x, y, t: now, start: false });
      broken = false;
      while (points.length > POINTS) points.shift();
    } else broken = true;
    lastX = x;
    lastY = y;
    lastT = now;
  }

  /** One smoothed stroke: x, y, nx, ny, u (0 fresh to 1 gone) for each step. */
  function smooth(from: number, to: number, ages: number[]) {
    const out: number[][] = [];
    const at = (i: number) => points[Math.max(from, Math.min(to, i))];
    for (let i = from; i < to; i++) {
      const a = at(i - 1);
      const b = at(i);
      const c = at(i + 1);
      const d = at(i + 2);
      for (let s = i === from ? 0 : 1; s <= 3; s++) {
        const t = s / 3;
        const curve = (p0: number, p1: number, p2: number, p3: number) =>
          0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
        out.push([curve(a.x, b.x, c.x, d.x), curve(a.y, b.y, c.y, d.y), 0, 0, ages[i] + (ages[i + 1] - ages[i]) * t]);
      }
    }
    for (let i = 0; i < out.length; i++) {
      const a = out[Math.max(0, i - 1)];
      const b = out[Math.min(out.length - 1, i + 1)];
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      out[i][2] = -(b[1] - a[1]) / run;
      out[i][3] = (b[0] - a[0]) / run;
    }
    return out;
  }

  /** Fills one lane. Everything with the same grain goes into one path, so there are no seams. */
  function lane(steps: number[][], color: number, side: number, width: number, dry: number) {
    // Solid for the first part of the stroke, then it dries out toward the tail.
    const grain = (u: number) => Math.min(3, Math.floor(Math.max(0, u - 0.3) * 5.7));
    for (let level = 0; level < 4; level++) {
      ctx.beginPath();
      for (let i = 1; i < steps.length; i++) {
        const [ax, ay, anx, any, au] = steps[i - 1];
        const [bx, by, bnx, bny, bu] = steps[i];
        if (grain((au + bu) / 2) !== level) continue;
        // Offset from the centre, and half width. Both close up toward the tail.
        const ao = side * (1 - 0.55 * au);
        const bo = side * (1 - 0.55 * bu);
        const aw = (width / 2) * Math.max(0, 1 - au * au);
        const bw = (width / 2) * Math.max(0, 1 - bu * bu);
        ctx.moveTo(ax - scrollX + anx * (ao + aw), ay - scrollY + any * (ao + aw));
        ctx.lineTo(bx - scrollX + bnx * (bo + bw), by - scrollY + bny * (bo + bw));
        ctx.lineTo(bx - scrollX + bnx * (bo - bw), by - scrollY + bny * (bo - bw));
        ctx.lineTo(ax - scrollX + anx * (ao - aw), ay - scrollY + any * (ao - aw));
        ctx.closePath();
      }
      ctx.fillStyle = layer.fill(color, level + dry);
      ctx.fill();
    }
  }

  function head([x, y, nx, ny, u]: number[]) {
    const half = (LANE / 2) * Math.max(0, 1 - u * u);
    const ahead = Math.atan2(-nx, ny);
    [0, 1, 2].forEach((c) => {
      const off = (c - 1) * LANE * 0.96 * (1 - 0.55 * u);
      ctx.beginPath();
      ctx.arc(x - scrollX + nx * off, y - scrollY + ny * off, half, ahead - Math.PI / 2, ahead + Math.PI / 2);
      ctx.fillStyle = layer.fill(c, 0);
      ctx.fill();
    });
  }

  function trail(now: number) {
    while (points.length && now - points[0].t > LIFE) points.shift();
    if (points.length < 2) return;
    // Age by time or by distance from the head, whichever is further along.
    const ages = new Array<number>(points.length);
    let back = 0;
    for (let i = points.length - 1; i >= 0; i--) {
      if (i < points.length - 1 && !points[i + 1].start) back += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
      ages[i] = Math.min(1, Math.max((now - points[i].t) / LIFE, back / LENGTH));
      layer.mark(points[i].x - scrollX, points[i].y - scrollY, 40);
    }
    let from = 0;
    for (let i = 1; i <= points.length; i++) {
      if (i < points.length && !points[i].start) continue;
      if (i - from > 1) {
        const steps = smooth(from, i - 1, ages);
        // A thin paper rim underneath, so the ribbon still reads over the stripes themselves.
        lane(steps, 4, 0, LANE * 3 + 4, 0);
        [0, 1, 2].forEach((c) => lane(steps, c, (c - 1) * LANE * 0.96, LANE, 0));
        // Stray bristles along both edges.
        lane(steps, 0, -LANE * 1.95, 1.3, 1);
        lane(steps, 2, LANE * 1.95, 1.3, 1);
        // Round off the leading end of the newest stroke, where the brush still touches.
        if (i === points.length) head(steps[steps.length - 1]);
      }
      from = i;
    }
  }

  // ---------- Splash ----------
  const pool: Fleck[] = Array.from({ length: POOL }, () => ({
    live: false, x: 0, y: 0, vx: 0, vy: 0, floor: 0, turn: 0, spin: 0, color: 0, age: 0, landed: 0,
    shape: new Float32Array(14),
  }));
  let next = 0;
  let down = { type: "", x: 0, y: 0 };

  function splash(x: number, y: number, dark: boolean) {
    for (let n = 0; n < BURST; n++) {
      const f = pool[(next = (next + 1) % POOL)];
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
      const speed = 160 + Math.random() * 180;
      f.live = true;
      f.x = x;
      f.y = y;
      f.vx = Math.cos(angle) * speed;
      f.vy = Math.sin(angle) * speed;
      f.floor = y + 24 + Math.random() * 66;
      f.turn = Math.random() * Math.PI * 2;
      f.spin = (Math.random() - 0.5) * 7;
      f.color = n % 4 === 3 && dark ? 4 : n % 4;
      f.age = 0;
      f.landed = 0;
      // A ragged dab: longer than it is wide.
      const long = 5.5 + Math.random() * 4.5;
      const wide = long * (0.45 + Math.random() * 0.25);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const r = 0.75 + Math.random() * 0.45;
        f.shape[i * 2] = Math.cos(a) * long * r;
        f.shape[i * 2 + 1] = Math.sin(a) * wide * r;
      }
    }
  }

  /** Moves and draws the flecks. True while any is left. */
  function flecks(dt: number) {
    let any = false;
    for (const f of pool) {
      if (!f.live) continue;
      f.age += dt;
      if (!f.landed) {
        f.vx *= 1 - 1.2 * dt;
        f.vy = f.vy * (1 - 0.5 * dt) + GRAVITY * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.turn += f.spin * dt;
        if (f.vy > 0 && f.y >= f.floor) {
          f.y = f.floor;
          f.landed = f.age;
        }
      }
      const gone = f.landed ? Math.max(0, f.age - f.landed - REST) / SHRINK : 0;
      if (gone >= 1) {
        f.live = false;
        continue;
      }
      any = true;
      const x = f.x - scrollX;
      const y = f.y - scrollY;
      const size = 1 - gone;
      ctx.save();
      ctx.translate(x, y);
      // Landed paint lies flat and spreads a little.
      if (f.landed) ctx.scale(1.2 * size, 0.5 * size);
      ctx.rotate(f.landed ? 0 : f.turn);
      ctx.beginPath();
      ctx.moveTo(f.shape[0], f.shape[1]);
      for (let i = 2; i < 14; i += 2) ctx.lineTo(f.shape[i], f.shape[i + 1]);
      ctx.closePath();
      ctx.fillStyle = layer.fill(f.color, gone > 0.5 ? 1 : 0);
      ctx.fill();
      ctx.restore();
      layer.mark(x, y, 18);
    }
    return any;
  }

  const effect: Effect = {
    measure() {
      scrollX = window.scrollX;
      scrollY = window.scrollY;
      layer.resize(document.documentElement.clientWidth, window.innerHeight);
    },
    step(dt) {
      const now = performance.now();
      sample(now);
      if (!points.length && !pool.some((f) => f.live)) return false;
      layer.begin();
      trail(now);
      const flying = flecks(dt);
      layer.end();
      return flying || points.length > 0;
    },
    reset() {
      points.length = 0;
      pool.forEach((f) => (f.live = false));
      lastT = 0;
      broken = true;
      layer.clear();
    },
  };
  add(effect);

  document.addEventListener("pointerdown", (event) => {
    down = { type: event.pointerType, x: event.clientX, y: event.clientY };
  });
  document.addEventListener("click", (event) => {
    if (!hoverMotion() || down.type !== "mouse" || event.button !== 0 || event.detail === 0 || event.defaultPrevented) return;
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6) return;
    if (window.getSelection()?.toString()) return;
    const target = event.target as Element;
    if (target.closest(CONTROLS)) return;
    const night = document.documentElement.dataset.sky;
    const dark = !!target.closest(".night, .site-footer, .stripes .base") || (!!night && night !== "day" && !!target.closest(".hero, .site-header"));
    splash(event.pageX, event.pageY, dark);
    wake();
  });
}
