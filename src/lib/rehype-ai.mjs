// Wraps the word "AI" in <span class="ai"> so TASA Orbiter's capital I reads as I.
// Skips code and links, the same as the live site's runtime fix, but runs at build time.
const SKIP = new Set(["code", "pre", "a", "script", "style"]);
const PATTERN = /\bAI\b/g;

function split(value) {
  const parts = [];
  let last = 0;
  for (const match of value.matchAll(PATTERN)) {
    if (match.index > last) parts.push({ type: "text", value: value.slice(last, match.index) });
    parts.push({
      type: "element",
      tagName: "span",
      properties: { className: ["ai"] },
      children: [{ type: "text", value: "AI" }],
    });
    last = match.index + 2;
  }
  if (last < value.length) parts.push({ type: "text", value: value.slice(last) });
  return parts;
}

function walk(node) {
  if (!node.children) return;
  if (node.type === "element" && SKIP.has(node.tagName)) return;
  const next = [];
  for (const child of node.children) {
    if (child.type === "text" && PATTERN.test(child.value)) {
      PATTERN.lastIndex = 0;
      next.push(...split(child.value));
    } else {
      walk(child);
      next.push(child);
    }
  }
  node.children = next;
}

export default function rehypeAi() {
  return (tree) => walk(tree);
}
