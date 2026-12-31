// Mouse hover extras: the light that follows the pointer (cards, work rows, night tiles), tilting
// tiles and logos, and buttons that lean toward the pointer. Extra elements are built on the first
// real mouse move, so touch and reduced motion keep the plain page. Movement is transform only.
import { hoverMotion, onHoverMotionChange } from "./hover";
import { add, remove, watch, onFirstMouse, pointer, type Effect } from "./pointer";

const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
/** Frame-rate independent easing toward a target. */
const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

function mouseOver(el: HTMLElement, enter: (event: PointerEvent) => void, leave?: () => void) {
  el.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse" && hoverMotion()) enter(event);
  });
  if (leave) el.addEventListener("pointerleave", leave);
}

function box(className: string, html: string) {
  const el = document.createElement("span");
  el.className = className;
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = html;
  return el;
}

/** Moves the element's .hover-light under the pointer. CSS fades it in and out. */
function light(el: HTMLElement) {
  let spot: HTMLElement | null = null;
  let rect: DOMRect | null = null;
  let inside = false;
  let x = NaN;
  let y = NaN;
  const effect: Effect = {
    measure() {
      rect = el.getBoundingClientRect();
    },
    step(dt) {
      spot ??= el.querySelector<HTMLElement>(".hover-light");
      if (!inside || !pointer.on || !spot || !rect) {
        remove(effect);
        return false;
      }
      const tx = pointer.x - rect.left;
      const ty = pointer.y - rect.top;
      x = Number.isNaN(x) ? tx : ease(x, tx, 18, dt);
      y = Number.isNaN(y) ? ty : ease(y, ty, 18, dt);
      spot.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      return Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5;
    },
    reset() {
      x = y = NaN;
    },
  };
  mouseOver(
    el,
    () => {
      inside = true;
      x = y = NaN;
      add(effect);
    },
    () => (inside = false)
  );
}

/** Tips the element toward the pointer and lifts it a little. */
function tilt(el: HTMLElement, max: number, lift: number) {
  let inside = false;
  let rx = 0;
  let ry = 0;
  let up = 0;
  let cx = 0;
  let cy = 0;
  let w = 1;
  let h = 1;
  const effect: Effect = {
    measure() {
      const r = el.getBoundingClientRect();
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2 + up * lift;
      w = el.offsetWidth || 1;
      h = el.offsetHeight || 1;
    },
    step(dt) {
      const on = inside && pointer.on;
      const tx = on ? clamp((pointer.y - cy) / (h / 2), 1) * -max : 0;
      const ty = on ? clamp((pointer.x - cx) / (w / 2), 1) * max : 0;
      rx = ease(rx, tx, 14, dt);
      ry = ease(ry, ty, 14, dt);
      up = ease(up, on ? 1 : 0, 14, dt);
      if (!on && up < 0.01) {
        effect.reset();
        remove(effect);
        return false;
      }
      el.style.transform = `perspective(800px) translateY(${(-lift * up).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      return Math.abs(tx - rx) + Math.abs(ty - ry) > 0.05 || Math.abs((on ? 1 : 0) - up) > 0.01;
    },
    reset() {
      rx = ry = up = 0;
      el.style.transform = "";
    },
  };
  mouseOver(
    el,
    () => {
      inside = true;
      add(effect);
    },
    () => {
      inside = false;
      add(effect);
    }
  );
}

/** A button that leans toward a nearby pointer. */
function magnet(el: HTMLElement) {
  const RANGE = 70;
  let x = 0;
  let y = 0;
  let rect = { left: 0, top: 0, right: 0, bottom: 0 };
  const effect: Effect = {
    // The resting box, so the button does not chase itself.
    measure() {
      const r = el.getBoundingClientRect();
      rect = { left: r.left - x, top: r.top - y, right: r.right - x, bottom: r.bottom - y };
    },
    step(dt) {
      const away = Math.hypot(
        Math.max(rect.left - pointer.x, pointer.x - rect.right, 0),
        Math.max(rect.top - pointer.y, pointer.y - rect.bottom, 0)
      );
      // Full strength close in, fading over the outer half of the range.
      const pull = pointer.on && !el.matches(":focus-visible") ? Math.max(0, Math.min(1, (RANGE - away) / (RANGE / 2))) : 0;
      const tx = pull * clamp((pointer.x - (rect.left + rect.right) / 2) * 0.3, 10);
      const ty = pull * clamp((pointer.y - (rect.top + rect.bottom) / 2) * 0.3, 6);
      x = ease(x, tx, 16, dt);
      y = ease(y, ty, 16, dt);
      const busy = Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1;
      if (!busy && !pull) x = y = 0;
      const value = x || y ? `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)` : "";
      if (el.style.transform !== value) el.style.transform = value;
      return busy;
    },
    reset() {
      x = y = 0;
      el.style.transform = "";
    },
  };
  watch(el, effect);
}

export function hoverFx() {
  const cards = all(".card");
  const boxes = all(".work-list li, .next, .principle");

  onFirstMouse(() => {
    const edges = ["t", "r", "b", "l"].map((side) => `<i class="edge edge-${side}"></i>`).join("");
    const bars = [1, 2, 3].map((n) => `<i class="bar bar-${n}"></i>`).join("");
    cards.forEach((card) => card.appendChild(box("card-fx", `<span class="hover-light"></span>${edges}${bars}`)));
    boxes.forEach((el) => el.appendChild(box("light-box", `<span class="hover-light"></span>`)));
    all("[data-magnet]").forEach(magnet);
  });

  cards.forEach((card) => {
    light(card);
    // The stripes slide in from the side the pointer entered.
    mouseOver(card, (event) => {
      const r = card.getBoundingClientRect();
      card.dataset.from = event.clientX > r.left + r.width / 2 ? "right" : "left";
    });
  });
  boxes.forEach(light);
  all(".tiles li, .principle").forEach((el) => tilt(el, 5, 4));
  all("a.hero-logo, .logos a, a.footer-logo").forEach((el) => tilt(el, 6, 3));

  onHoverMotionChange(() => {
    if (hoverMotion()) return;
    all("[data-magnet], .tiles li, .principle, a.hero-logo, .logos a, a.footer-logo").forEach((el) => (el.style.transform = ""));
  });
}
