// The stripes are strings and the mouse plays them. Each band swells toward the pointer, follows it,
// sends a wave outward, and wobbles to rest when the pointer leaves. Crossing a band plucks it.
// A band is cut into narrow slices. Each slice is only skewed and moved (transform), so the slices
// read as one smooth curve and nothing is laid out again. At rest the slices are hidden and the
// band paints itself as usual.
import { flecks, type Streak } from "./flecks";
import { hoverMotion } from "./hover";
import { pointer, watch, type Effect } from "./pointer";

export interface BendOptions {
  /** Watched for visibility. The effect only runs while it is near the screen. */
  el: Element;
  /** -1 bends up, 1 bends down. */
  dir: -1 | 1;
  /** Peak bend in px, one per band. */
  amps: number[];
  /** The elements to bend, one per band. Called in the write phase, so it may create them. */
  hosts(): HTMLElement[];
  /** Where the resting bands are, in viewport px. Read phase. Defaults to the union of the hosts. */
  bounds?(): { left: number; right: number; top: number; bottom: number } | null;
  /** Changes when the hosts must be rebuilt for a reason other than their size. */
  key?(): string;
  /** Scales the bend along a band, by local x. */
  envelope?(x: number): number;
  /** Narrowest slice in px. Smaller is smoother and costs more. Defaults to 32. */
  slice?: number;
  ready?(): boolean;
  onLive?(live: boolean): void;
  /** Where to put the flecks of light. They lie over the band stack. */
  flecks?: HTMLElement;
  /** Also sway in the wind (see breeze). */
  breeze?: boolean;
}

/** The wind, set by weather-fx.ts. side is 1 toward the right, gust eases 0 to 1 and back. */
export const breeze = { power: 0, side: 1, gust: 0 };

let windy: (x: number) => number = () => 0;
/** How far the top band of the windy set is bent at a viewport x, in px. */
export const heroLift = (x: number) => windy(x);

/** How far above and below the stripes they start to reach for the pointer. */
const REACH = 140;
/** Width of the swell (the sigma of a bell curve), in px. */
const SPREAD = 115;
const STIFF = 180;
/** Pull between neighbouring points, at 32px spacing. It carries the wave outward. */
const LINK = 500;
const DAMP = 9;
const STEP = 1 / 120;

interface Strand {
  host: HTMLElement;
  amp: number;
  width: number;
  height: number;
  slice: number;
  n: number;
  y: Float32Array;
  v: Float32Array;
  slices: HTMLElement[];
  drawn: string[];
  // Cached rect: left edge, horizontal scale, vertical middle.
  left: number;
  scale: number;
  mid: number;
  prevY: number;
  /** Where each point is pulled to. Reused every frame. */
  targets: Float32Array;
  /** Light streaks lifted off the band's paint, so they can move on their own. */
  streaks: Streak[];
}

const COPY = ["background-color", "background-image", "background-size", "background-position", "background-repeat"];
const MASK = ["mask-image", "mask-size", "mask-position", "mask-repeat"];

/** Splits a computed list at its top-level commas. */
function layers(value: string) {
  const list: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    else if (value[i] === ")") depth--;
    else if (value[i] === "," && !depth) {
      list.push(value.slice(from, i).trim());
      from = i + 1;
    }
  }
  list.push(value.slice(from).trim());
  return list;
}

/**
 * The band's own paint, so each slice can show exactly the same picture. With lift, the leading
 * gradient layers (the light streaks) are left out and returned, to be drawn as moving pieces.
 */
function paintOf(host: HTMLElement, lift: boolean) {
  const style = getComputedStyle(host);
  const values = COPY.map((p) => style.getPropertyValue(p));
  const streaks: Streak[] = [];
  const images = layers(values[1]);
  let count = 0;
  while (lift && images[count]?.startsWith("linear-gradient")) count++;
  if (count) {
    const sizes = layers(values[2]);
    const places = layers(values[3]);
    const width = host.offsetWidth;
    const height = host.offsetHeight;
    for (let i = 0; i < count; i++) {
      // "34% 1px" and "72% 68%".
      const [w, h] = sizes[i].split(" ").map(parseFloat);
      const [x, y] = places[i].split(" ").map(parseFloat);
      const length = (width * w) / 100;
      streaks.push({
        image: images[i],
        length,
        thick: h,
        x: ((width - length) * x) / 100,
        y: ((height - h) * y) / 100 + h / 2 - height / 2,
      });
    }
    for (let p = 1; p < values.length; p++) values[p] = layers(values[p]).slice(count).join(",");
  }
  let css = COPY.map((p, i) => `${p}:${values[i]}`).join(";");
  for (const p of MASK) {
    const value = style.getPropertyValue(p) || style.getPropertyValue(`-webkit-${p}`);
    if (value) css += `;-webkit-${p}:${value};${p}:${value}`;
  }
  return { css, streaks };
}

function build(host: HTMLElement, amp: number, narrowest: number, lift: boolean): Strand {
  const { css: paint, streaks } = paintOf(host, lift);
  const width = host.offsetWidth;
  const height = host.offsetHeight;
  const slice = Math.max(narrowest, Math.ceil((width * narrowest) / 1536));
  const n = Math.max(1, Math.ceil(width / slice));
  const slices: HTMLElement[] = [];
  const all = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const x = i * slice;
    const el = document.createElement("span");
    el.className = "slice";
    el.setAttribute("aria-hidden", "true");
    // 1px of overlap hides the joins.
    el.style.cssText = `left:${x}px;width:${Math.min(slice + 1, width - x)}px`;
    // A full-width copy of the band, shifted so only this slice's part shows. Grain and masks line up.
    const skin = document.createElement("span");
    skin.style.cssText = `${paint};left:${-x}px;width:${width}px`;
    el.appendChild(skin);
    all.appendChild(el);
    slices.push(el);
  }
  host.appendChild(all);
  return {
    host,
    amp,
    width,
    height,
    slice,
    n,
    y: new Float32Array(n + 1),
    v: new Float32Array(n + 1),
    targets: new Float32Array(n + 1),
    slices,
    drawn: [],
    left: 0,
    scale: 1,
    mid: 0,
    prevY: NaN,
    streaks,
  };
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function bend(options: BendOptions) {
  const { el, dir, amps, envelope } = options;
  let strands: Strand[] = [];
  let builtKey = "";
  let live = false;
  let box: { left: number; right: number; top: number; bottom: number } | null = null;
  let stale = false;
  let unpainted = false;
  let dust: ReturnType<typeof flecks> | null = null;
  let holderLeft = 0;
  let holderTop = 0;
  // Built without flecks and lifted streaks, for wind where no mouse can play the stripes.
  let bare = false;

  const setLive = (on: boolean) => {
    if (live === on) return;
    live = on;
    strands.forEach((s) => s.host.classList.toggle("is-live", on));
    options.onLive?.(on);
  };

  const teardown = () => {
    setLive(false);
    strands.forEach((s) => s.slices.forEach((slice) => slice.remove()));
    strands = [];
    dust?.remove();
    dust = null;
    box = null;
    stale = false;
  };

  const near = () => {
    if (!pointer.on || !box) return 0;
    const dy = Math.max(box.top - pointer.y, pointer.y - box.bottom, 0);
    const dx = Math.max(box.left - pointer.x, pointer.x - box.right, 0);
    return smooth(1 - Math.hypot(dx, dy) / REACH);
  };

  const curve = (s: Strand, x: number) => {
    const at = Math.max(0, Math.min(s.width, x));
    const i = Math.min(s.n - 1, Math.floor(at / s.slice));
    const t = Math.min(1, at / s.slice - i);
    return (s.y[i] + (s.y[i + 1] - s.y[i]) * t) * (envelope ? envelope(at) : 1);
  };
  if (options.breeze) {
    windy = (x) => {
      const s = strands[0];
      return live && s ? curve(s, (x - s.left) / (s.scale || 1)) : 0;
    };
  }

  const effect: Effect = {
    measure() {
      stale = false;
      // Scrolling back can unpaint a live set. Checked here, in the read phase, only after a scroll or resize.
      unpainted = live && !!options.ready && !options.ready();
      let top = Infinity;
      let bottom = -Infinity;
      let left = Infinity;
      let right = -Infinity;
      for (const s of strands) {
        const r = s.host.getBoundingClientRect();
        s.left = r.left;
        s.scale = s.width ? r.width / s.width : 1;
        s.mid = r.top + r.height / 2;
        top = Math.min(top, r.top);
        bottom = Math.max(bottom, r.bottom);
        left = Math.min(left, r.left);
        right = Math.max(right, r.right);
        // A new size needs new slices.
        if (Math.abs(s.host.offsetWidth - s.width) > 1 || s.host.offsetHeight !== s.height) stale = true;
      }
      if (options.bounds) box = options.bounds();
      else if (strands.length) box = { left, right, top, bottom };
      else box = el.getBoundingClientRect();
      // After bounds(), which may refresh the geometry the key is made from.
      if (strands.length && options.key && options.key() !== builtKey) stale = true;
      if (options.flecks) {
        const holder = options.flecks.getBoundingClientRect();
        holderLeft = holder.left;
        holderTop = holder.top;
      }
    },

    step(dt) {
      if (unpainted) {
        unpainted = false;
        effect.reset();
      }
      // A mouse has arrived on a set that was built for wind alone.
      if (bare && strands.length && hoverMotion()) stale = true;
      if (stale) {
        teardown();
        effect.measure();
      }
      const pull = near();
      const blow = options.breeze ? breeze.power * breeze.gust : 0;
      if (!live && !pull && !blow) return false;
      // Wait until the stripes are painted. Wind alone tries again with its next gust.
      if (!live && options.ready && !options.ready()) return !!pull;

      if (!strands.length) {
        const hosts = options.hosts();
        bare = !hoverMotion();
        const lit = !!options.flecks && !bare;
        strands = hosts.map((host, i) => build(host, amps[i], options.slice ?? 32, lit));
        builtKey = options.key?.() ?? "";
        if (options.flecks && !bare) {
          const holder = options.flecks.getBoundingClientRect();
          const rects = hosts.map((h) => h.getBoundingClientRect());
          // Room above and below for the bend.
          const room = Math.max(...amps) * 1.4;
          const top = Math.min(...rects.map((r) => r.top)) - room;
          const height = Math.max(...rects.map((r) => r.bottom)) + room - top;
          dust = flecks(options.flecks, strands, top - holder.top, height);
        }
        effect.measure();
      }
      setLive(true);

      let speed = 0;
      let force = 0;
      const time = performance.now() / 1000;
      for (const s of strands) {
        const { y, v, n } = s;
        // Narrow windows get a smaller bend.
        const peak = dir * s.amp * pull * Math.min(1, Math.max(0.6, s.width / 900));
        const local = (pointer.x - s.left) / (s.scale || 1);

        // Pluck: the pointer has just crossed the middle of this band.
        const offset = pointer.y - s.mid;
        if (pointer.on && s.prevY * offset < 0 && local > 0 && local < s.width) {
          const kick = Math.max(-500, Math.min(500, pointer.vy * 0.45));
          const at = Math.round(local / s.slice);
          for (let i = Math.max(0, at - 2); i <= Math.min(n, at + 2); i++) v[i] += kick * (1 - Math.abs(i - at) / 3);
        }
        s.prevY = pointer.on && offset !== 0 ? offset : NaN;

        const { targets } = s;
        // All bands share a phase and upper bands move more, so they fan apart and never cross.
        const sway = dir * s.amp * 0.35 * blow * Math.min(1, Math.max(0.6, s.width / 900));
        for (let i = 0; i <= n; i++) {
          const d = (Math.min(i * s.slice, s.width) - local) / SPREAD;
          targets[i] = peak * Math.exp((-d * d) / 2);
          if (sway) targets[i] += sway * (0.55 + 0.45 * Math.sin((i * s.slice) / 100 - breeze.side * time * 1.5));
        }
        const limit = s.amp * 1.4;
        // Keeps the wave's speed in px the same for any slice width.
        const tie = LINK * (32 / s.slice) ** 2;
        for (let left = dt; left > 0; left -= STEP) {
          const h = Math.min(STEP, left);
          for (let i = 0; i <= n; i++) {
            const link = y[i > 0 ? i - 1 : i] + y[i < n ? i + 1 : i] - 2 * y[i];
            v[i] += (STIFF * (targets[i] - y[i]) + tie * link - DAMP * v[i]) * h;
          }
          for (let i = 0; i <= n; i++) y[i] = Math.max(-limit, Math.min(limit, y[i] + v[i] * h));
        }

        // Speed alone is not enough: it is near zero at the top of every wobble.
        for (let i = 0; i <= n; i++) {
          const link = y[i > 0 ? i - 1 : i] + y[i < n ? i + 1 : i] - 2 * y[i];
          speed = Math.max(speed, Math.abs(v[i]));
          if (Math.abs(y[i]) < limit) force = Math.max(force, Math.abs(STIFF * (targets[i] - y[i]) + tie * link));
        }
        const bent = (i: number) => y[i] * (envelope ? envelope(Math.min(i * s.slice, s.width)) : 1);
        let from = bent(0);
        for (let i = 0; i < n; i++) {
          const to = bent(i + 1);
          const run = Math.min(s.slice, s.width - i * s.slice);
          const value = `matrix(1,${((to - from) / run).toFixed(4)},0,1,0,${from.toFixed(2)})`;
          if (s.drawn[i] !== value) s.slices[i].style.transform = s.drawn[i] = value;
          from = to;
        }
      }

      const lit = dust
        ? dust.step(
            dt,
            strands.map((s) => ({
              left: s.left,
              scale: s.scale,
              mid: s.mid,
              width: s.width,
              height: s.height,
              curve: (x: number) => curve(s, x),
            })),
            pull,
            holderLeft,
            holderTop
          )
        : false;

      const still = speed < 3 && force < 60;
      if (still && !pull && !lit && !blow) {
        effect.reset();
        return false;
      }
      // With the pointer close, the flecks keep drifting and twinkling.
      return !still || lit || !!blow;
    },

    reset() {
      if (!strands.length) return;
      setLive(false);
      dust?.clear();
      for (const s of strands) {
        s.y.fill(0);
        s.v.fill(0);
        s.drawn = [];
        s.prevY = NaN;
        s.slices.forEach((slice) => (slice.style.transform = ""));
      }
    },
  };

  watch(el, effect);
}
