/** True only for a real hover pointer with motion allowed. Checked at event time, so settings can change. */
export const hoverMotion = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
