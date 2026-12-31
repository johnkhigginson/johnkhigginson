// Mouse hover for the stripe sets (src/components/Stripes.astro): a ripple lift. Each band rises over a
// soft shadow in a quick wave, then settles. Runs only for a real hover pointer with motion allowed.
// No layout properties are animated.
import { hoverMotion } from "./hover";

const up = (px: number) => `translateY(${-px}px)`;

function ripple(set: HTMLElement, hero: boolean): Animation[] {
  const bands = Array.from(set.querySelectorAll<HTMLElement>(":scope > .band"));
  const rise = hero ? 11 : 6;
  // How far the shadow shows below the band at the top of the lift.
  const peek = hero ? 6 : 3;
  return bands.flatMap((band, i) => {
    const shadow = document.createElement("span");
    shadow.className = "band-shadow";
    shadow.setAttribute("aria-hidden", "true");
    // The component's styles are scoped, but .band-shadow is matched with :global under .stripes.
    Object.assign(shadow.style, {
      left: `${band.offsetLeft}px`,
      top: `${band.offsetTop}px`,
      width: `${band.offsetWidth}px`,
      height: `${band.offsetHeight}px`,
      // The hero bands also carry a scroll-driven translate. Match it.
      translate: getComputedStyle(band).translate,
      // Each shadow sits under its own band and over the next one down.
      zIndex: String(2 * (bands.length - i) - 1),
    });
    band.style.zIndex = String(2 * (bands.length - i));
    set.appendChild(shadow);

    const timing: KeyframeAnimationOptions = { duration: 560, delay: i * 90, easing: "ease-in-out" };
    const lift = band.animate(
      [
        { transform: up(0) },
        { transform: up(rise), offset: 0.4 },
        { transform: up(-rise * 0.15), offset: 0.75 },
        { transform: up(0) },
      ],
      timing
    );
    const cast = shadow.animate(
      [
        { transform: up(0), opacity: 0 },
        // It follows the band, a little behind, so only a soft edge shows.
        { transform: up(rise - peek), opacity: 1, offset: 0.4 },
        { transform: up(0), opacity: 0, offset: 0.8 },
        { transform: up(0), opacity: 0 },
      ],
      timing
    );
    lift.finished
      .finally(() => {
        band.style.zIndex = "";
        shadow.remove();
      })
      .catch(() => {});
    return [lift, cast];
  });
}

export function stripeHover() {
  document.querySelectorAll<HTMLElement>(".stripes").forEach((set) => {
    const hero = set.classList.contains("stripes--hero");
    let busy = false;

    set.addEventListener("pointerenter", (event) => {
      if (busy || event.pointerType === "touch" || !hoverMotion()) return;
      busy = true;
      const runs = ripple(set, hero);
      Promise.allSettled(runs.map((a) => a.finished)).then(() => (busy = false));
    });
  });
}
