const fine = "(hover: hover) and (pointer: fine)";
const reduce = "(prefers-reduced-motion: reduce)";

/** True only for a real hover pointer with motion allowed. Checked at event time, so settings can change. */
export const hoverMotion = () => window.matchMedia(fine).matches && !window.matchMedia(reduce).matches;

/** Runs when either setting flips, so live effects can stop. */
export const onHoverMotionChange = (cb: () => void) => {
  window.matchMedia(fine).addEventListener("change", cb);
  window.matchMedia(reduce).addEventListener("change", cb);
};
