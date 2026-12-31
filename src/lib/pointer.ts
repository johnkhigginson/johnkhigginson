// One mouse tracker and one animation loop, shared by every hover effect.
// Each frame has two phases: every effect reads layout first, then every effect writes.
// The loop stops as soon as nothing is moving, so an idle page runs no frames.
import { hoverMotion, onHoverMotionChange } from "./hover";

/** Where the mouse is, in viewport pixels. vy is its vertical speed in px/s. */
export const pointer = { x: -1e4, y: -1e4, vy: 0, on: false };

export interface Effect {
  /** Read phase. Only reads layout. Runs when the cached rects may be stale. */
  measure(): void;
  /** Write phase. Returns true while it still needs frames. */
  step(dt: number): boolean;
  /** Drop straight back to rest. */
  reset(): void;
}

const effects = new Set<Effect>();
let firstMouse: (() => void)[] | null = [];
let dirty = true;
let raf = 0;
let last = 0;
let lastMove = 0;

function frame(now: number) {
  raf = 0;
  const dt = Math.min(0.032, last ? (now - last) / 1000 : 1 / 60);
  if (dirty) {
    dirty = false;
    effects.forEach((e) => e.measure());
  }
  let busy = false;
  effects.forEach((e) => (busy = e.step(dt) || busy));
  last = busy ? now : 0;
  if (busy) wake();
}

export function wake() {
  if (!raf && effects.size) raf = requestAnimationFrame(frame);
}

function invalidate() {
  dirty = true;
  if (pointer.on) wake();
}

/** Reads layout again on the next frame. For changes that no pointer or scroll event reports. */
export function remeasure() {
  dirty = true;
  wake();
}

export function add(effect: Effect) {
  effects.add(effect);
  dirty = true;
  wake();
}

export function remove(effect: Effect) {
  effects.delete(effect);
}

/** Keep an effect in the loop only while its element is near the screen. */
const watched = new Map<Element, Effect[]>();
let io: IntersectionObserver | null = null;
export function watch(el: Element, effect: Effect) {
  io ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        for (const e of watched.get(entry.target) ?? []) {
          if (entry.isIntersecting) add(e);
          else {
            e.reset();
            remove(e);
          }
        }
      }
    },
    { rootMargin: "160px 0px" }
  );
  const list = watched.get(el);
  if (list) {
    // Already observed, so no new callback will come. Join straight away.
    list.push(effect);
    add(effect);
  } else {
    watched.set(el, [effect]);
    io.observe(el);
  }
}

/** Runs once, on the first real mouse move. Extra DOM is built then, so touch never gets it. */
export function onFirstMouse(cb: () => void) {
  if (firstMouse) firstMouse.push(cb);
  else cb();
}

function release() {
  if (!pointer.on) return;
  pointer.on = false;
  wake();
}

window.addEventListener(
  "pointermove",
  (event) => {
    if (event.pointerType !== "mouse" || !hoverMotion()) return;
    const span = event.timeStamp - lastMove;
    pointer.vy = span > 0 && span < 100 ? ((event.clientY - pointer.y) / span) * 1000 : 0;
    lastMove = event.timeStamp;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.on = true;
    if (firstMouse) {
      const run = firstMouse;
      firstMouse = null;
      run.forEach((cb) => cb());
      dirty = true;
    }
    wake();
  },
  { passive: true }
);

// Anything that can move an element under a still pointer.
window.addEventListener(
  "scroll",
  () => {
    // A still mouse has no speed, so scrolling a band past it can't pluck with an old one.
    pointer.vy = 0;
    invalidate();
  },
  { passive: true, capture: true }
);
window.addEventListener("resize", invalidate, { passive: true });
window.addEventListener("animationend", invalidate, true);
new ResizeObserver(invalidate).observe(document.body);

document.documentElement.addEventListener("pointerleave", release);
window.addEventListener("blur", release);
document.addEventListener("visibilitychange", () => document.hidden && release());

onHoverMotionChange(() => {
  if (hoverMotion()) return;
  cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
  pointer.on = false;
  effects.forEach((e) => e.reset());
});
