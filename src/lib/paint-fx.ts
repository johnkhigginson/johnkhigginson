// A splash of brushed paint flecks on a click, on the shared pointer loop (pointer.ts).
// Loaded on the first real mouse move, so touch and reduced motion never fetch it.
import { hoverMotion } from "./hover";
import { paintTile, PAINT } from "./paint-layer";
import { add, wake, type Effect } from "./pointer";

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
  let scrollX = window.scrollX;
  let scrollY = window.scrollY;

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
      if (flying) flecks(dt);
      return flying > 0;
    },
    reset() {
      flying = 0;
      for (const b of bursts) {
        b.flying = 0;
        b.flecks.forEach((f) => (f.live = false));
        b.tile.show(false);
      }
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
