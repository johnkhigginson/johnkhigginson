/** True once an element's paint front has reached the end, so nothing lights up over bare paper. */
export const painted = (el: Element) =>
  !el.closest(".paint-wait") &&
  el
    .getAnimations()
    .every(
      (a) =>
        !(a instanceof CSSAnimation && a.animationName.startsWith("paint")) ||
        a.effect?.getComputedTiming().progress === 1
    );
