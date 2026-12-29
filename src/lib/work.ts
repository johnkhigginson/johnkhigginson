// Display numbers and project colors for case studies, derived from each entry's order.
const COLORS = ["var(--rust)", "var(--orange)", "var(--gold)", "var(--peach)", "var(--teal)"];

export const projectNumber = (order: number) => String(order).padStart(2, "0");
export const projectColor = (order: number) => COLORS[(order - 1) % COLORS.length];
// Peach is too faint on cream for thin lines and glyphs. Those use gold in its place; bars keep peach.
export const projectLine = (order: number) => projectColor(order).replace("--peach", "--gold");
export const ai = (s: string) => s.replace(/\bAI\b/g, '<span class="ai">AI</span>');
