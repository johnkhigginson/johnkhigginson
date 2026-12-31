// Flecks of light on the painted bands. Each one has a home on its band and its own weight, so it
// trails behind the bend, gets brushed aside by the pointer, drifts, twinkles and settles back.
// Flecks are only visible near the pointer. The hero's light streaks lie in the same layer: at rest
// they sit exactly where the band paints them, and while live they trail, ripple and slide.
// Everything is a span over the band stack, moved by transform and opacity only. Each span is its
// own compositor layer, so moving it needs no layout and no repaint. Flecks borrow spans from a
// fixed pool only while they are lit.
import { pointer } from "./pointer";

/** Where one band is this frame. */
export interface Lane {
  /** Left edge and horizontal scale, in viewport px. */
  left: number;
  scale: number;
  /** Vertical middle of the resting band, in viewport px. */
  mid: number;
  width: number;
  height: number;
  /** The bend at a local x, in px. */
  curve(x: number): number;
}

/** A light streak painted on a band: local x and length, and px below the band's middle. */
export interface Streak {
  x: number;
  length: number;
  y: number;
  thick: number;
  image: string;
}

interface Thread extends Streak {
  lane: number;
  seg: number;
  parts: Slot[];
  // One spring per joint: offset from the band, its speed, and the bend under it last frame.
  o: Float32Array;
  v: Float32Array;
  under: Float32Array;
  stiff: number;
  slip: number;
  phase: number;
}

/** A span and what was last written to it. */
interface Slot {
  el: HTMLElement;
  a: number;
  b: number;
  d: number;
  x: number;
  y: number;
  opacity: number;
}

interface Fleck {
  slot: Slot | null;
  lane: number;
  // Home: local x, and px above or below the band's middle.
  x: number;
  y: number;
  // Offset from home, and its speed.
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  alpha: number;
  stiff: number;
  damp: number;
  /** How much of the band's movement this fleck is left behind by, 0 to 1. */
  slip: number;
  phase: number;
  rate: number;
  /** The bend under it last frame. */
  under: number;
}

/** Half width of the lit patch. */
const LIGHT = 250;
/** Radius and strength of the brush around the pointer. */
const BRUSH = 95;
const PUSH = 1700;
/** One fleck for this many square px of band. */
const AREA = 320;
/** Most spans the flecks of one set may use at once. */
const POOL = 240;
/** A streak is drawn in pieces about this long, so it can bend. */
const SEG = 48;
/** Side of a fleck's span. Its real size is a scale on this. */
const BOX = 8;
/** A streak's resting opacity. Its paint is made stronger to match, so there is room to shimmer. */
const REST = 0.7;

// The transform is set from the start: gaining one later would force a layout.
function span(layer: HTMLElement, css: string, opacity: number): Slot {
  const el = document.createElement("span");
  el.style.cssText = `${css};transform:matrix(1,0,0,1,0,0);opacity:${opacity}`;
  layer.appendChild(el);
  return { el, a: 1, b: 0, d: 1, x: 0, y: 0, opacity };
}

/** Writes only what can be seen to change: half a pixel of movement, or 0.1 of opacity. */
function draw(slot: Slot, a: number, b: number, d: number, x: number, y: number, opacity: number) {
  if (
    Math.abs(x - slot.x) > 0.5 ||
    Math.abs(y - slot.y) > 0.5 ||
    Math.abs(a - slot.a) > 0.02 ||
    Math.abs(b - slot.b) > 0.02 ||
    d !== slot.d
  ) {
    slot.a = a;
    slot.b = b;
    slot.d = d;
    slot.x = x;
    slot.y = y;
    slot.el.style.transform = `matrix(${a.toFixed(3)},${b.toFixed(3)},0,${d.toFixed(3)},${x.toFixed(1)},${y.toFixed(1)})`;
  }
  fade(slot, opacity);
}

function fade(slot: Slot, opacity: number) {
  const o = Math.round(opacity * 10) / 10;
  if (slot.opacity !== o) slot.el.style.opacity = String((slot.opacity = o));
}

export function flecks(
  holder: HTMLElement,
  sizes: { width: number; height: number; streaks: Streak[] }[],
  top: number,
  height: number
) {
  const layer = document.createElement("span");
  layer.className = "flecks";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `top:${top}px;width:${holder.offsetWidth}px;height:${height}px;display:none`;
  holder.appendChild(layer);

  const threads: Thread[] = [];
  const all: Fleck[] = [];
  sizes.forEach((size, lane) => {
    for (const streak of size.streaks) {
      const count = Math.ceil(streak.length / SEG);
      const seg = streak.length / count;
      const image = streak.image.replace(/0\.6\)/g, `${(0.6 / REST).toFixed(2)})`);
      const parts = Array.from({ length: count }, (_, i) =>
        span(
          layer,
          `width:${seg}px;height:${streak.thick}px;background:${image} ${-i * seg}px 0 / ${streak.length}px 100% no-repeat`,
          REST
        )
      );
      threads.push({
        ...streak,
        lane,
        seg,
        parts,
        o: new Float32Array(count + 1),
        v: new Float32Array(count + 1),
        under: new Float32Array(count + 1),
        stiff: 16 + Math.random() * 22,
        slip: 0.6 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Stay inside the fibres at the band's edges.
    const reach = size.height / 2 - Math.min(4, size.height * 0.18);
    const count = Math.round((size.width * size.height) / AREA);
    for (let n = 0; n < count; n++) {
      const dash = Math.random() < 0.18;
      const stiff = 12 + Math.random() * 48;
      const dot = 2.4 + Math.random() * 2.2;
      const w = dash ? 8 + Math.random() * 12 : dot;
      const h = dash ? 2 : dot;
      all.push({
        slot: null,
        lane,
        x: Math.random() * size.width,
        y: (Math.random() * 2 - 1) * reach,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        w,
        h,
        alpha: 0.7 + Math.random() * 0.3,
        stiff,
        damp: 2 * (0.35 + Math.random() * 0.3) * Math.sqrt(stiff),
        slip: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        rate: 0.8 + Math.random() * 2.4,
        under: 0,
      });
    }
  });

  // Enough for the flecks inside one lit patch, with some spare.
  const widest = Math.max(...sizes.map((size) => size.width));
  const need = Math.ceil(all.length * Math.min(1, (LIGHT * 2.2) / widest));
  const free = Array.from({ length: Math.min(POOL, need) }, () =>
    span(layer, `width:${BOX}px;height:${BOX}px;background:var(--paper)`, 0)
  );

  let shown = false;
  let time = 0;
  let light = pointer.x;
  let glow = 0;
  let lastX = pointer.x;
  let drag = 0;

  const hide = (f: Fleck) => {
    if (!f.slot) return;
    fade(f.slot, 0);
    free.push(f.slot);
    f.slot = null;
  };

  return {
    remove: () => layer.remove(),
    clear() {
      glow = 0;
      layer.style.display = "none";
      shown = false;
      for (const f of all) {
        f.ox = f.oy = f.vx = f.vy = f.under = 0;
        hide(f);
      }
      for (const t of threads) {
        t.o.fill(0);
        t.v.fill(0);
        t.under.fill(0);
      }
    },
    /** Moves and draws one frame. Returns true until the flecks are dark and everything is home. */
    step(dt: number, lanes: Lane[], pull: number, originX: number, originY: number) {
      if (!shown) {
        shown = true;
        layer.style.display = "";
      }
      // Positions are inside the layer, which starts above the holder.
      originY += top;
      time += dt;
      light += (pointer.x - light) * (1 - Math.exp(-7 * dt));
      // Fades out more slowly than in, so the settling can be seen.
      glow += (pull - glow) * (1 - Math.exp((pull > glow ? -9 : -2.5) * dt));
      const speed = pointer.on && dt ? Math.max(-900, Math.min(900, (pointer.x - lastX) / dt)) : 0;
      drag += (speed - drag) * (1 - Math.exp(-12 * dt));
      lastX = pointer.x;
      let moving = false;

      for (const t of threads) {
        const lane = lanes[t.lane];
        // The whole streak slides slowly along the band.
        const slide = Math.sin(time * 0.9 + t.phase) * 22 * glow;
        const limit = lane.height / 2 - 2;
        const shine = REST + glow * (0.14 + 0.2 * Math.sin(time * 1.7 + t.phase * 2));
        let x0 = 0;
        let y0 = 0;
        for (let i = 0; i <= t.parts.length; i++) {
          const x = t.x + i * t.seg + slide;
          const under = lane.curve(x);
          t.o[i] -= (under - t.under[i]) * t.slip;
          t.under[i] = under;
          const sx = lane.left + x * lane.scale;
          const dy = lane.mid + under + t.y + t.o[i] - pointer.y;
          let a = -t.stiff * t.o[i] - 0.7 * Math.sqrt(t.stiff) * t.v[i];
          const d = Math.hypot(sx - pointer.x, dy);
          if (pointer.on && d < BRUSH) a += Math.sign(dy || 1) * PUSH * 0.6 * (1 - d / BRUSH) ** 2 * pull;
          t.v[i] += a * dt;
          t.o[i] += t.v[i] * dt;
          if (Math.abs(t.o[i]) > 0.4 || Math.abs(t.v[i]) > 4) moving = true;

          const ripple = Math.sin(time * 2.1 + i * t.seg * 0.014 + t.phase) * 2.2 * glow;
          const y = under + Math.max(-limit, Math.min(limit, t.y + t.o[i] + ripple));
          const px = sx - originX;
          const py = lane.mid + y - t.thick / 2 - originY;
          if (i) {
            const run = px - x0;
            draw(t.parts[i - 1], run / t.seg, (py - y0) / t.seg, 1, x0, y0, shine);
          }
          x0 = px;
          y0 = py;
        }
      }

      for (const f of all) {
        const lane = lanes[f.lane];
        const x = f.x + f.ox;
        const under = lane.curve(x);
        // The band moves out from under the fleck, and the fleck catches up.
        f.oy -= (under - f.under) * f.slip;
        f.under = under;

        const sx = lane.left + x * lane.scale;
        let ax = -f.stiff * f.ox - f.damp * f.vx;
        let ay = -f.stiff * f.oy - f.damp * f.vy;
        const dx = sx - pointer.x;
        const dy = lane.mid + under + f.y + f.oy - pointer.y;
        const d = Math.hypot(dx, dy);
        if (pointer.on && d < BRUSH) {
          const near = (1 - d / BRUSH) ** 2 * pull;
          ax += (dx / (d || 1)) * PUSH * near + drag * 7 * near;
          ay += (dy / (d || 1)) * PUSH * near;
        }
        f.vx += ax * dt;
        f.vy += ay * dt;
        f.ox += f.vx * dt;
        f.oy += f.vy * dt;
        // Never off the paint.
        const limit = Math.max(Math.abs(f.y), lane.height / 2 - 2);
        if (Math.abs(f.y + f.oy) > limit) {
          f.oy = Math.sign(f.y + f.oy) * limit - f.y;
          f.vy *= 0.5;
        }
        if (Math.abs(f.ox) + Math.abs(f.oy) > 0.4 || Math.abs(f.vx) + Math.abs(f.vy) > 4) moving = true;

        const far = Math.abs(sx - light) / LIGHT;
        const wave = Math.sin(time * f.rate * 1.6 + f.phase);
        const twinkle = 0.75 + 0.25 * wave;
        const a = far >= 1 ? 0 : f.alpha * twinkle * glow * (1 - far ** 4) ** 2;
        if (a < 0.05) {
          hide(f);
          continue;
        }
        // Idle drift, each on its own slow loop. It dies away with the light.
        const driftX = Math.sin(time * f.rate * 0.7 + f.phase * 3) * 7 * glow;
        const driftY = Math.cos(time * f.rate * 0.9 + f.phase * 5) * 2.8 * glow;
        const at = f.x + f.ox;
        const fit = lane.height / 2 - 2;
        const rise = Math.max(-fit, Math.min(fit, f.y + f.oy + driftY));
        const px = lane.left + at * lane.scale + driftX - originX - f.w / 2;
        const py = lane.mid + lane.curve(at) + rise - originY - f.h / 2;
        // Lean with the curve.
        const slope = (lane.curve(at + 8) - lane.curve(at - 8)) / 16;
        f.slot ??= free.pop() ?? null;
        if (!f.slot) continue;
        const wide = f.w / BOX;
        draw(f.slot, wide, slope * wide, f.h / BOX, px, py, Math.min(1, a));
      }
      return moving || glow >= 0.01;
    },
  };
}
