// Small fixed canvases for brushed paint, each just big enough for what it shows and moved to it by
// transform. A full-screen canvas would upload the whole viewport on every frame.
// Paint is solid color: half-clear or speckled gold on cream reads as peach. It thins, splits into
// bristles and shrinks instead. No patterns, filters or readbacks.

export const PAINT = ["#D8412E", "#EC6F2D", "#F39A35", "#2A5A8C", "#FBF6EC"] as const;

export function paintTile(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.className = "paint-layer";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = `width:${width}px;height:${height}px;visibility:hidden`;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;

  let ratio = 0;
  let shown = false;

  const tile = {
    ctx,
    ratio: 1,
    /** Moves the tile to a viewport position, wipes it, and lets drawing go on in viewport px. */
    place(x: number, y: number) {
      tile.ratio = Math.min(1.5, window.devicePixelRatio || 1);
      if (tile.ratio !== ratio) {
        ratio = tile.ratio;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      const left = Math.round(x);
      const top = Math.round(y);
      canvas.style.transform = `translate(${left}px,${top}px)`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio, 0, 0, ratio, -left * ratio, -top * ratio);
      return [left, top] as const;
    },
    show(on: boolean) {
      if (on === shown) return;
      shown = on;
      canvas.style.visibility = on ? "" : "hidden";
    },
  };
  return tile;
}
