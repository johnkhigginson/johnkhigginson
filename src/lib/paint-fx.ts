// Two bits of brushed paint that follow the mouse, on the shared pointer loop (pointer.ts):
// a short three-color ribbon behind a moving cursor, and a splash of flecks on a click.
// Loaded on the first real mouse move, so touch and reduced motion never fetch it.
import { hoverMotion } from "./hover";
import { paintTile, PAINT } from "./paint-layer";
import { add, wake, pointer, type Effect } from "./pointer";

/** Cursor speed (px/s) that starts laying paint. Ordinary movement clears it. */
const SPEED = 130;
/** The trail is at most this old and this long. */
const LIFE = 700;
const LENGTH = 260;
/** Cursor samples kept, one per frame. */
const POINTS = 64;
/** Curve steps between two samples. */
const SUB = 2;
/** Width of each of the three lanes at the head. */
const LANE = 8;

/** The trail's canvas. Holds the longest ribbon in any direction. */
const TILE = 360;

const BURST = 26;
/** Clicks that can be in the air at once. */
const BURSTS = 3;
/** A burst's canvas, and where the click sits in it. Holds the fastest fleck. */
const SPLASH_W = 540;
const SPLASH_H = 320;
const SPLASH_UP = 180;
const GRAVITY = 1200;
const REST = 0.5;
const SHRINK = 0.35;
/** Longest fleck, in px. Flecks run from 10px to this. */
const FLECK = 18;
const SPRITE = 24;
const SHAPES = 4;
/** A click on any of these is for the page, not for paint. */
const CONTROLS =
  'a, button, input, textarea, select, label, summary, iframe, [role="button"], [contenteditable], [tabindex]:not(main), .card--still';

interface Fleck {
  live: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  floor: number;
  turn: number;
  spin: number;
  size: number;
  sprite: number;
  age: number;
  /** Age when it landed, or 0 while it flies. */
  landed: number;
}

/** Ragged dabs, drawn once: every color in a few shapes. */
function sprites() {
  const scale = 2;
  return PAINT.flatMap((color) =>
    Array.from({ length: SHAPES }, () => {
      const tile = document.createElement("canvas");
      tile.width = tile.height = SPRITE * scale;
      const t = tile.getContext("2d")!;
      t.scale(scale, scale);
      t.translate(SPRITE / 2, SPRITE / 2);
      const wide = FLECK * (0.3 + Math.random() * 0.1);
      t.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const r = 0.82 + Math.random() * 0.3;
        t.lineTo(Math.cos(a) * (FLECK / 2) * r, Math.sin(a) * wide * r);
      }
      t.fillStyle = color;
      t.fill();
      return tile;
    })
  );
}

export function paintFx() {
  const ribbon = paintTile(TILE, TILE);
  const { ctx } = ribbon;
  let scrollX = window.scrollX;
  let scrollY = window.scrollY;

  // ---------- Trail ----------
  // Samples are in viewport px, so only the mouse can add paint. Scrolling moves nothing here.
  const px = new Float32Array(POINTS);
  const py = new Float32Array(POINTS);
  const pt = new Float64Array(POINTS);
  const starts = new Uint8Array(POINTS);
  const ages = new Float32Array(POINTS);
  let count = 0;
  let lastX = NaN;
  let lastY = NaN;
  let lastT = 0;
  let broken = true;
  let muted = false;

  document.addEventListener("pointerover", (event) => {
    muted = !!(event.target as Element).closest?.("input, textarea, select, iframe, .card--still");
  });

  /** Drops the oldest samples. */
  function drop(n: number) {
    px.copyWithin(0, n, count);
    py.copyWithin(0, n, count);
    pt.copyWithin(0, n, count);
    starts.copyWithin(0, n, count);
    count -= n;
  }

  function push(x: number, y: number, t: number, start: boolean) {
    if (count === POINTS) drop(1);
    px[count] = x;
    py[count] = y;
    pt[count] = t;
    starts[count] = start ? 1 : 0;
    count++;
  }

  function sample(now: number) {
    if (!pointer.on) {
      lastT = 0;
      broken = true;
      return;
    }
    const { x, y } = pointer;
    const span = now - lastT;
    const fresh = !lastT || span > 120;
    const dist = fresh ? 0 : Math.hypot(x - lastX, y - lastY);
    if (!fresh && !dist) return;
    if (fresh || dist > 300 || muted) broken = true;
    else if ((dist / Math.max(8, span)) * 1000 > SPEED) {
      if (broken || !count) push(lastX, lastY, now, true);
      push(x, y, now, false);
      broken = false;
    } else broken = true;
    lastX = x;
    lastY = y;
    lastT = now;
  }

  // The smoothed stroke being drawn: position, normal and age (0 fresh to 1 gone) for each step.
  const STEPS = POINTS * SUB + 1;
  const sx = new Float32Array(STEPS);
  const sy = new Float32Array(STEPS);
  const nx = new Float32Array(STEPS);
  const ny = new Float32Array(STEPS);
  const su = new Float32Array(STEPS);
  let steps = 0;

  const curve = (p0: number, p1: number, p2: number, p3: number, t: number) =>
    0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

  /** Smooths samples from..to into the step buffers, newest last. */
  function smooth(from: number, to: number) {
    steps = 0;
    for (let i = from; i < to; i++) {
      const a = i > from ? i - 1 : from;
      const d = i + 2 <= to ? i + 2 : to;
      for (let s = i === from ? 0 : 1; s <= SUB; s++) {
        const t = s / SUB;
        sx[steps] = curve(px[a], px[i], px[i + 1], px[d], t);
        sy[steps] = curve(py[a], py[i], py[i + 1], py[d], t);
        su[steps] = ages[i] + (ages[i + 1] - ages[i]) * t;
        steps++;
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = i ? i - 1 : 0;
      const b = i < steps - 1 ? i + 1 : i;
      const run = Math.hypot(sx[b] - sx[a], sy[b] - sy[a]) || 1;
      nx[i] = -(sy[b] - sy[a]) / run;
      ny[i] = (sx[b] - sx[a]) / run;
    }
  }

  /**
   * One strand of the brush: a solid shape that narrows to nothing where its age reaches `end`.
   * Strands end at different ages, so the tail splits into bristles.
   */
  function strand(color: string, side: number, width: number, end: number) {
    let first = steps - 1;
    while (first > 0 && su[first - 1] < end) first--;
    if (steps - first < 2) return;
    ctx.beginPath();
    for (let pass = 1; pass >= -1; pass -= 2) {
      for (let k = first; k < steps; k++) {
        // Out along one edge, back along the other.
        const i = pass > 0 ? k : steps - 1 - (k - first);
        const u = Math.min(1, su[i] / end);
        const off = side * (1 - 0.45 * su[i]) + pass * (width / 2) * (1 - u * u * u);
        ctx.lineTo(sx[i] + nx[i] * off, sy[i] + ny[i] * off);
      }
    }
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Rounds off the leading end of the newest stroke, where the brush still touches. */
  function head() {
    const i = steps - 1;
    const u = su[i];
    const ahead = Math.atan2(-nx[i], ny[i]);
    for (let c = 0; c < 3; c++) {
      const off = (c - 1) * LANE * (1 - 0.45 * u);
      ctx.beginPath();
      ctx.arc(sx[i] + nx[i] * off, sy[i] + ny[i] * off, (LANE / 2) * Math.max(0, 1 - u), ahead - Math.PI / 2, ahead + Math.PI / 2);
      ctx.fillStyle = PAINT[c];
      ctx.fill();
    }
  }

  function trail(now: number) {
    let old = 0;
    while (old < count && now - pt[old] > LIFE) old++;
    if (old) drop(old);
    if (count < 2) return;
    // Age by time or by distance back from the head, whichever is further along. The box around
    // what still shows places the canvas.
    let back = 0;
    let left = px[count - 1];
    let right = left;
    let top = py[count - 1];
    let bottom = top;
    for (let i = count - 1; i >= 0; i--) {
      if (i < count - 1) {
        const run = Math.hypot(px[i + 1] - px[i], py[i + 1] - py[i]);
        if (back < LENGTH) {
          // Up to where the length runs out, part way along this piece if need be.
          const t = run ? Math.min(1, (LENGTH - back) / run) : 0;
          const x = px[i + 1] + (px[i] - px[i + 1]) * t;
          const y = py[i + 1] + (py[i] - py[i + 1]) * t;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
        back += run;
      }
      ages[i] = Math.min(1, Math.max((now - pt[i]) / LIFE, back / LENGTH));
    }
    ribbon.place((left + right - TILE) / 2, (top + bottom - TILE) / 2);
    let from = 0;
    for (let i = 1; i <= count; i++) {
      if (i < count && !starts[i]) continue;
      if (i - from > 1) {
        smooth(from, i - 1);
        // A thin paper rim underneath, so the ribbon still reads over the stripes themselves.
        strand(PAINT[4], 0, LANE * 3 + 4, 0.6);
        strand(PAINT[0], -LANE, LANE + 0.5, 0.86);
        strand(PAINT[1], 0, LANE + 0.5, 0.95);
        strand(PAINT[2], LANE, LANE + 0.5, 0.8);
        // Bristle marks in the body, then the loose hairs that outlast it.
        strand(PAINT[2], -2, 1.4, 0.7);
        strand(PAINT[0], 3, 1.4, 0.6);
        strand(PAINT[0], -LANE * 1.75, 1.8, 1);
        strand(PAINT[1], -LANE * 0.55, 2, 1);
        strand(PAINT[2], LANE * 0.6, 1.8, 0.98);
        strand(PAINT[1], LANE * 1.75, 1.5, 0.9);
        if (i === count) head();
      }
      from = i;
    }
  }

  // ---------- Splash ----------
  const art = sprites();
  /** One click's flecks on their own canvas, built the first time it is needed. */
  const burst = () => ({
    tile: paintTile(SPLASH_W, SPLASH_H),
    /** Where the click was, in page px. */
    x: 0,
    y: 0,
    flying: 0,
    flecks: Array.from({ length: BURST }, (): Fleck => ({
      live: false, x: 0, y: 0, vx: 0, vy: 0, floor: 0, turn: 0, spin: 0, size: 1, sprite: 0, age: 0, landed: 0,
    })),
  });
  const bursts: ReturnType<typeof burst>[] = [];
  let next = 0;
  let flying = 0;
  let down = { type: "", x: 0, y: 0 };

  /** Flecks live in page px, so paint that has landed stays put when the page scrolls. */
  function splash(x: number, y: number, dark: boolean) {
    const b = (bursts[next] ??= burst());
    next = (next + 1) % BURSTS;
    flying += BURST - b.flying;
    b.flying = BURST;
    b.x = x;
    b.y = y;
    for (let n = 0; n < BURST; n++) {
      const f = b.flecks[n];
      // An upward fan, spread evenly so no click comes out lopsided.
      const angle = -Math.PI / 2 + ((n + Math.random()) / BURST - 0.5) * 2.8;
      const speed = 230 + Math.random() * 290;
      f.live = true;
      f.x = x + Math.cos(angle) * 8;
      f.y = y + Math.sin(angle) * 8;
      f.vx = Math.cos(angle) * speed;
      f.vy = Math.sin(angle) * speed - 60;
      f.floor = y + 20 + Math.random() * 90;
      f.turn = Math.random() * Math.PI * 2;
      f.spin = (Math.random() - 0.5) * 9;
      f.size = (10 + Math.random() * (FLECK - 10)) / FLECK;
      const color = n % 4 === 3 && dark ? 4 : n % 4;
      f.sprite = color * SHAPES + ((Math.random() * SHAPES) | 0);
      f.age = 0;
      f.landed = 0;
    }
  }

  /** Moves and draws the flecks. */
  function flecks(dt: number) {
    for (const b of bursts) {
      if (!b.flying) continue;
      b.tile.place(b.x - scrollX - SPLASH_W / 2, b.y - scrollY - SPLASH_UP);
      // place() set the context to viewport px. Each fleck needs its own matrix, so keep the origin.
      const art2d = b.tile.ctx;
      const { e, f: down2d } = art2d.getTransform();
      const r = b.tile.ratio;
      for (const f of b.flecks) {
        if (!f.live) continue;
        f.age += dt;
        if (!f.landed) {
          f.vx *= 1 - 1.6 * dt;
          f.vy = f.vy * (1 - 0.8 * dt) + GRAVITY * dt;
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
          b.flying--;
          flying--;
          continue;
        }
        // Pops a little oversize, then shrinks away at the end.
        const pop = f.age < 0.22 ? 1 + 0.3 * Math.sin((f.age / 0.22) * Math.PI) : 1;
        const size = f.size * pop * (1 - gone * gone) * r;
        // Landed paint lies flat.
        const cos = f.landed ? 1 : Math.cos(f.turn);
        const sin = f.landed ? 0 : Math.sin(f.turn);
        const flat = f.landed ? 0.6 : 1;
        art2d.setTransform(cos * size, sin * size, -sin * size * flat, cos * size * flat, (f.x - scrollX) * r + e, (f.y - scrollY) * r + down2d);
        art2d.drawImage(art[f.sprite], -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
      }
      b.tile.show(b.flying > 0);
    }
  }

  const effect: Effect = {
    measure() {
      scrollX = window.scrollX;
      scrollY = window.scrollY;
    },
    step(dt) {
      const now = performance.now();
      sample(now);
      if (!count && !flying) return false;
      trail(now);
      if (flying) flecks(dt);
      // A lone leftover sample draws nothing.
      ribbon.show(count > 1);
      return flying > 0 || count > 0;
    },
    reset() {
      count = flying = 0;
      for (const b of bursts) {
        b.flying = 0;
        b.flecks.forEach((f) => (f.live = false));
        b.tile.show(false);
      }
      ribbon.show(false);
      lastT = 0;
      broken = true;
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
