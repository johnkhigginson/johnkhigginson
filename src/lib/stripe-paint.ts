// Fallback for browsers without view() scroll timelines: stripe sets below the fold paint once,
// by time, when they scroll into view. CSS alone never hides a band there (see global.css).
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!CSS.supports("animation-timeline: view()") && !reduce.matches && "IntersectionObserver" in window) {
  const sets = Array.from(document.querySelectorAll<HTMLElement>(".stripes--rule, .stripes--footer, .trail")).filter(
    (el) => el.getBoundingClientRect().top > window.innerHeight
  );
  // The huge top margin counts a set as seen when a jump skips straight past it.
  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.replace("paint-wait", "paint-now");
      io.unobserve(target);
    }
  }, { rootMargin: "100000px 0px 0px 0px" });
  for (const el of sets) {
    el.classList.add("paint-wait");
    io.observe(el);
  }
}
