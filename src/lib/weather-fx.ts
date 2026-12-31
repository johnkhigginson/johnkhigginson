// Weather in the hero: snow, rain and a halftone sun on one canvas behind the text and stripes, plus
// the timing for gusts and thunder. It runs on the shared loop (pointer.ts) and only while the hero
// is near the screen. Haze and sheen are CSS layers, shown from here. Loaded by weather.ts.
import { paintTile, PAINT } from "./paint-layer";
import { remeasure, wake, watch, type Effect } from "./pointer";
import { breeze, heroLift } from "./stripe-bend";

export interface Scene {
  /** 0 to 1 each. */
  sun: number;
  haze: number;
  fog: boolean;
  rain: number;
  snow: number;
  flash: boolean;
  /** How hard it blows, 0 to 1. */
  wind: number;
  /** Sideways travel for each px fallen. Positive is toward the right. */
  lean: number;
}

const BLUE = PAINT[3];
const PAPER = PAINT[4];
/** Blue Hour, the soft night color. */
const DUSK = "#EBD3BB";
/** Side of a flake sprite. */
const SPRITE = 12;
/** A gust takes this many seconds to rise and fall. */
const GUST = 5;
/** Particles fade out over this distance around text. */
const SOFT = 24;
/** The front strip over the top of the rust band: how far it reaches above the edge, and its height. */
const ABOVE = 28;
const LEDGE = 44;
/** A ripple on the stripe lasts this long, in seconds. */
const RIPPLE = 0.35;

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  kind: number;
}

/** A settled flake. dy is from the top edge of the rust band. */
interface Rest {
  x: number;
  dy: number;
  size: number;
  kind: number;
  lift: number;
}

/** A splash from rain, or a settled flake shaken loose. */
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** How much shows behind it. */
  keep: number;
}

/** A ragged dab, drawn once. With a rim, a blue lower edge keeps paper visible on cream. */
function dab(color: string, rim?: string) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = SPRITE * 2;
  const t = tile.getContext("2d")!;
  t.scale(2, 2);
  const points = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const r = (SPRITE / 2 - 1.5) * (0.75 + Math.random() * 0.3);
    return [SPRITE / 2 + Math.cos(a) * r, SPRITE / 2 + Math.sin(a) * r] as const;
  });
  const fill = (style: string, down: number) => {
    t.beginPath();
    for (const [x, y] of points) t.lineTo(x, y + down);
    t.fillStyle = style;
    t.fill();
  };
  if (rim) fill(rim, 1.5);
  fill(color, 0);
  return tile;
}

export function weatherFx(hero: HTMLElement, scene: Scene) {
  const root = document.documentElement;
  const stripes = hero.querySelector<HTMLElement>(".stripes");
  const haze = hero.querySelector<HTMLElement>(".sky-haze");
  const flash = hero.querySelector<HTMLElement>(".sky-flash");
  const sheen = hero.querySelector<HTMLElement>(".sky-sheen");
  const bands = stripes ? Array.from(stripes.querySelectorAll<HTMLElement>(":scope > .band")) : [];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const phone = window.matchMedia("(max-width: 40rem)").matches;
  const tile = paintTile(1, 1, { host: hero, ratio: 1 });
  const { ctx } = tile;
  // In front of the stripes, for what lands on them: settled snow and rain splashes.
  const ledge = scene.snow || scene.rain ? paintTile(1, 1, { host: hero, ratio: 1 }) : null;
  ledge?.ctx.canvas.classList.add("sky-ledge");

  const night = () => !!root.dataset.sky && root.dataset.sky !== "day";
  const rand = (from: number, to: number) => from + Math.random() * (to - from);
  /** Pool sizes: fewer on phones, and fewer when it is light. */
  const count = (wide: number, narrow: number, strength: number) =>
    strength ? Math.round((phone ? narrow : wide) * (0.3 + 0.7 * strength)) : 0;

  // Day: blue flecks, and paper with a blue rim. Night: paper and Blue Hour.
  const day = [dab(BLUE), dab(PAPER, BLUE)];
  const dark = [dab(PAPER), dab(DUSK)];

  const flakes: Flake[] = Array.from({ length: count(90, 36, scene.snow) }, (_, i) => ({
    x: 0, y: 0, size: rand(4, 10), speed: rand(24, 58), phase: rand(0, 6.3), kind: i % 2,
  }));
  const streaks: Flake[] = Array.from({ length: count(110, 40, scene.rain) }, (_, i) => ({
    x: 0, y: 0, size: rand(18, 34), speed: rand(620, 860), phase: rand(0.55, 1), kind: i % 2,
  }));
  const settled: (Rest | null)[] = new Array(scene.snow ? (phone ? 40 : 100) : 0).fill(null);
  const bits: Bit[] = Array.from({ length: scene.snow || scene.rain ? 40 : 0 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0 }));
  const ripples = Array.from({ length: scene.rain ? 24 : 0 }, () => ({ x: 0, life: 0 }));
  let head = 0;
  let nextBit = 0;
  let nextRipple = 0;

  let width = 0;
  let height = 0;
  /** The top of the rust band, where things land. */
  let edge = 0;
  let left = 0;
  let boxes: Box[] = [];
  let paused = false;
  let visible = false;
  let dirty = true;
  let time = 0;
  let odd = false;
  let carry = 0;
  let gustAt = -1;
  let gustTimer = 0;
  let gusted = false;
  let flashTimer = 0;

  const still = () => reduce.matches || paused;

  /** 0 behind small text, the box's share behind the headline, 1 in the open. */
  function open(x: number, y: number) {
    let f = 1;
    for (const b of boxes) {
      const dx = Math.max(b.left - x, x - b.right, 0);
      const dy = Math.max(b.top - y, y - b.bottom, 0);
      if (dx >= SOFT || dy >= SOFT) continue;
      const d = Math.min(1, Math.hypot(dx, dy) / SOFT);
      f = Math.min(f, b.keep + (1 - b.keep) * d);
    }
    return f;
  }

  /** Spreads everything over the sky, so the first frame already looks like weather. */
  function scatter() {
    for (const p of flakes.concat(streaks)) {
      p.x = rand(0, width);
      p.y = rand(0, edge);
    }
    settled.fill(null);
    head = 0;
    // Some snow has already settled, so it shows from the first frame.
    for (let i = 0; i < settled.length / 2; i++) land(rand(0, width), i % 2);
  }

  function land(x: number, kind: number) {
    // Just inside the ragged edge, where paper stands out against the rust.
    settled[head] = { x, dy: rand(1, 5), size: rand(6, 9.5), kind, lift: NaN };
    head = (head + 1) % settled.length;
  }

  function throwBit(x: number, y: number, vx: number, vy: number) {
    const b = bits[nextBit];
    nextBit = (nextBit + 1) % bits.length;
    b.x = x;
    b.y = y;
    b.vx = vx;
    b.vy = vy;
    b.life = 0.3;
  }

  function move(dt: number) {
    time += dt;
    const push = breeze.gust * scene.wind * scene.lean * 90;
    const wrap = (p: Flake) => {
      if (p.x < -20) p.x += width + 40;
      else if (p.x > width + 20) p.x -= width + 40;
    };
    for (const p of flakes) {
      p.y += p.speed * dt;
      p.x += (Math.sin(time * 1.1 + p.phase) * 9 + p.speed * scene.lean + push) * dt;
      wrap(p);
      if (p.y >= edge) {
        land(p.x, p.kind);
        p.y = -10;
        p.x = rand(0, width);
      }
    }
    for (const p of streaks) {
      p.y += p.speed * dt;
      p.x += (p.speed * scene.lean + push) * dt;
      wrap(p);
      if (p.y >= edge) {
        for (let i = Math.random() < 0.5 ? 2 : 3; i; i--) throwBit(p.x, edge + 3, rand(-70, 70), rand(-140, -70));
        const ring = ripples[nextRipple];
        nextRipple = (nextRipple + 1) % ripples.length;
        ring.x = p.x;
        ring.life = RIPPLE;
        p.y = -p.size - rand(0, 60);
        p.x = rand(0, width);
      }
    }
    for (const r of ripples) r.life -= dt;
    for (const b of bits) {
      if (b.life <= 0) continue;
      b.life -= dt;
      b.vy += 600 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
  }

  function draw() {
    tile.place(0, 0);
    const dim = night();
    const art = dim ? dark : day;

    if (scene.sun && !dim) {
      const radius = Math.max(56, Math.min(120, width * 0.09)) * (0.7 + 0.3 * scene.sun);
      const cx = width - radius * 0.8;
      const cy = radius * 0.8;
      // Two passes, one per color. Solid dots only: half-clear gold on cream reads as peach.
      for (const outer of [false, true]) {
        ctx.beginPath();
        for (let row = 0, y = cy - radius; y <= cy + radius; row++, y += 8) {
          for (let x = cx - radius + (row % 2) * 4.5; x <= cx + radius; x += 9) {
            const k = 1 - Math.hypot(x - cx, y - cy) / radius;
            if (k <= 0 || k < 0.45 !== outer) continue;
            const r = (0.8 + 3.2 * k) * open(x, y);
            if (r < 0.5) continue;
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2);
          }
        }
        ctx.fillStyle = outer ? PAINT[1] : PAINT[2];
        ctx.fill();
      }
    }

    const flake = (to: CanvasRenderingContext2D, x: number, y: number, size: number, sprite: HTMLCanvasElement, flat = 1) => {
      const alpha = open(x, y);
      if (alpha < 0.05) return;
      to.globalAlpha = alpha;
      to.drawImage(sprite, x - size / 2, y - (size * flat) / 2, size, size * flat);
    };
    for (const p of flakes) flake(ctx, p.x, p.y, p.size, art[p.kind]);

    if (streaks.length) {
      ctx.strokeStyle = dim ? DUSK : BLUE;
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      // One path and one stroke for each of three strengths.
      for (let level = 1; level <= 3; level++) {
        ctx.beginPath();
        for (const p of streaks) {
          const tail = p.x - p.size * scene.lean;
          // A long streak can reach into text from outside it, so look along its whole length.
          const clear = Math.min(open(p.x, p.y), open((p.x + tail) / 2, p.y - p.size / 2), open(tail, p.y - p.size));
          if (Math.ceil(p.phase * clear * 3 - 0.15) !== level) continue;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(tail, p.y - p.size);
        }
        ctx.globalAlpha = [0.3, 0.55, 0.75][level - 1];
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    tile.show(true);
    if (ledge) drawLedge(dim, flake);
  }

  /** What has landed, drawn over the stripes. */
  function drawLedge(
    dim: boolean,
    flake: (to: CanvasRenderingContext2D, x: number, y: number, size: number, sprite: HTMLCanvasElement, flat?: number) => void
  ) {
    const front = ledge!.ctx;
    ledge!.place(0, edge - ABOVE);
    // A still picture rests on the flat band.
    const liftAt = (x: number) => (still() ? 0 : heroLift(left + x));
    // Paper on rust, day and night. By day its blue rim lifts it further.
    const snow = dim ? dark[0] : day[1];
    for (let i = 0; i < settled.length; i++) {
      const s = settled[i];
      if (!s) continue;
      // The oldest ten shrink away as new ones arrive.
      const age = (i - head + settled.length) % settled.length;
      const lift = liftAt(s.x);
      // A hard pluck throws it off. Wind moves the band too slowly to.
      if (!still() && Math.abs(lift - s.lift) > 3) {
        throwBit(s.x, edge + s.lift, rand(-30, 30), -90);
        settled[i] = null;
        continue;
      }
      s.lift = lift;
      // A little flattened, so it lies on the edge.
      flake(front, s.x, edge + s.dy + lift, s.size * Math.min(1, (age + 1) / 10), snow, 0.75);
    }

    // Rings spreading on the wet stripe.
    front.strokeStyle = dim ? DUSK : PAPER;
    front.lineWidth = 1.2;
    for (const r of ripples) {
      if (r.life <= 0) continue;
      const grown = 1 - r.life / RIPPLE;
      front.globalAlpha = 1 - grown * grown;
      front.beginPath();
      front.ellipse(r.x, edge + 5 + liftAt(r.x), 3 + 8 * grown, 1 + 1.5 * grown, 0, 0, Math.PI * 2);
      front.stroke();
    }

    for (const b of bits) {
      if (b.life <= 0) continue;
      // Paper over the stripe. Once in the air, blue by day.
      front.fillStyle = dim ? (scene.snow ? PAPER : DUSK) : b.y >= edge ? PAPER : BLUE;
      front.globalAlpha = open(b.x, b.y);
      front.fillRect(b.x - 1.4, b.y - 1.4, 2.8, 2.8);
    }
    front.globalAlpha = 1;
    ledge!.show(true);
  }

  // ---------- Gusts and thunder ----------
  function calm() {
    clearTimeout(gustTimer);
    gustTimer = 0;
    gustAt = -1;
    breeze.gust = 0;
  }

  function scheduleGust() {
    // The first one waits until the page has settled, and building the slices waits for an idle moment.
    gustTimer = window.setTimeout(
      () => {
        const go = () => {
          gustTimer = 0;
          gustAt = 0;
          gusted = true;
          wake();
        };
        if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 1000 });
        else go();
      },
      gusted ? rand(5000, 10000) : 2000
    );
  }

  function scheduleFlash(delay: number) {
    clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => {
      // One soft rise and fall, never a double flash, at least 20 s apart.
      if (visible && !still() && !document.hidden) {
        // Cream needs much more than the night sky to show a change.
        const peak = night() ? 0.12 : 0.55;
        flash?.animate?.([{ opacity: 0 }, { opacity: peak, offset: 0.3 }, { opacity: 0 }], { duration: 500 });
      }
      scheduleFlash(rand(20000, 40000));
    }, delay);
  }

  /** Shows the CSS layers that fit the weather, the time of day and the motion setting. */
  function layers() {
    if (haze) {
      haze.hidden = !scene.haze;
      haze.classList.toggle("is-fog", scene.fog);
      haze.style.setProperty("--haze", String(scene.haze));
    }
    if (sheen) sheen.hidden = !scene.sun || night() || reduce.matches;
    if (flash) flash.hidden = !scene.flash || reduce.matches;
  }

  const effect: Effect = {
    measure() {
      visible = true;
      if (!stripes || !bands.length) return;
      const box = hero.getBoundingClientRect();
      const top = stripes.getBoundingClientRect().top - box.top;
      const w = hero.clientWidth;
      const h = Math.ceil(top + bands[0].offsetHeight);
      left = box.left;

      // Where the text is, line by line.
      boxes = [];
      const keep = (r: DOMRect, share: number) => {
        if (r.width) boxes.push({ left: r.left - box.left, top: r.top - box.top, right: r.right - box.left, bottom: r.bottom - box.top, keep: share });
      };
      const range = document.createRange();
      const lines = (el: Element, share: number) => {
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode()) {
          if (!node.textContent?.trim()) continue;
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) keep(r, share);
        }
      };
      hero.querySelectorAll(".eyebrow, .lead").forEach((el) => lines(el, 0));
      hero.querySelectorAll("h1").forEach((el) => lines(el, night() ? 0.28 : 0.5));
      hero.querySelectorAll(".hero-logo, .btn").forEach((el) => keep(el.getBoundingClientRect(), 0));

      dirty = true;
      const resized = w !== width;
      if (resized || h !== height) {
        width = w;
        height = h;
        edge = top;
        tile.size(w, h);
        ledge?.size(w, LEDGE);
        if (haze) haze.style.height = `${h}px`;
        if (sheen) {
          sheen.style.top = `${top}px`;
          sheen.style.height = `${bands[bands.length - 1].getBoundingClientRect().bottom - box.top - top}px`;
        }
        if (resized) scatter();
      }
    },

    step(dt) {
      if (!width) return false;
      if (still()) {
        calm();
        if (dirty) draw();
        return (dirty = false);
      }
      const falling = !!(flakes.length || streaks.length);
      // Phones draw every second frame.
      if (phone) {
        carry += dt;
        odd = !odd;
        if (odd) return falling || gustAt >= 0 || dirty;
        dt = carry;
        carry = 0;
      }
      if (scene.wind) {
        breeze.power = scene.wind;
        breeze.side = scene.lean < 0 ? -1 : 1;
        if (gustAt >= 0) {
          gustAt += dt;
          breeze.gust = gustAt < GUST ? Math.sin((Math.PI * gustAt) / GUST) ** 2 : 0;
          if (gustAt >= GUST) gustAt = -1;
        }
        if (gustAt < 0 && !gustTimer) scheduleGust();
      }
      if (falling) move(dt);
      if (falling || dirty) draw();
      dirty = false;
      return falling || gustAt >= 0;
    },

    // Off screen, or the pointer and motion settings changed.
    reset() {
      visible = false;
      calm();
      dirty = true;
    },
  };

  layers();
  watch(hero, effect);
  if (scene.flash) scheduleFlash(6000);

  // Things that move text or change colors without a scroll or a mouse.
  new ResizeObserver(remeasure).observe(hero);
  hero.addEventListener("animationend", remeasure);
  document.fonts?.ready.then(remeasure);
  new MutationObserver(() => {
    layers();
    remeasure();
  }).observe(root, { attributes: true, attributeFilter: ["data-sky"] });
  // pointer.ts stops its loop on these. Start it again, still or moving.
  for (const query of ["(prefers-reduced-motion: reduce)", "(hover: hover) and (pointer: fine)"]) {
    window.matchMedia(query).addEventListener("change", () =>
      setTimeout(() => {
        layers();
        remeasure();
      })
    );
  }

  return {
    /** Whether there is anything a Pause button would stop. */
    moving: () =>
      !reduce.matches && !!(flakes.length || streaks.length || scene.haze || scene.wind || (scene.sun && !night())),
    pause(on: boolean) {
      paused = on;
      if (on) {
        calm();
        flash?.getAnimations?.().forEach((a) => a.cancel());
      }
      dirty = true;
      wake();
    },
  };
}
