// One fixed canvas for brushed paint (cursor trail and click splash), built on first use.
// Paint is never faded by opacity: half-clear gold on cream reads as peach. It thins, breaks up
// (sparser grain tiles) and shrinks instead.

export const PAINT = ["#D8412E", "#EC6F2D", "#F39A35", "#2A5A8C", "#FBF6EC"] as const;
/** Grain tiles per color, from solid to dry. */
const COVER = [1, 0.86, 0.62, 0.36];

export function paintLayer() {
  const canvas = document.createElement("canvas");
  canvas.className = "paint-layer";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.display = "none";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;

  let fills: (CanvasPattern | string)[][] = PAINT.map((color) => COVER.map(() => color));
  const speckle = new Image();
  speckle.onload = () => {
    fills = PAINT.map((color) =>
      COVER.map((cover) => {
        const tile = document.createElement("canvas");
        tile.width = tile.height = 128;
        const t = tile.getContext("2d")!;
        t.fillStyle = color;
        t.fillRect(0, 0, 128, 128);
        t.drawImage(speckle, 0, 0, 128, 128);
        // Punch out grains: the drier the paint, the more holes.
        t.globalCompositeOperation = "destination-out";
        t.fillStyle = "#000";
        // Short dashes, like dry bristles.
        for (let y = 0; y < 128; y += 2) {
          for (let x = 0; x < 128; x += 7) if (Math.random() > cover) t.fillRect(x + Math.random() * 3, y, 7, 2);
        }
        return ctx.createPattern(tile, "repeat") ?? color;
      })
    );
  };
  speckle.src = "/textures/speckle.png";

  let width = 0;
  let height = 0;
  let ratio = 1;
  // What was drawn last frame, and so far this frame, in viewport px.
  let old: number[] | null = null;
  let box: number[] | null = null;

  const layer = {
    ctx,
    fill: (color: number, level: number) => fills[color][Math.max(0, Math.min(COVER.length - 1, level))],
    resize(w: number, h: number) {
      const r = Math.min(1.5, window.devicePixelRatio || 1);
      if (w === width && h === height && r === ratio) return;
      width = w;
      height = h;
      ratio = r;
      canvas.width = Math.round(w * r);
      canvas.height = Math.round(h * r);
      old = null;
    },
    /** Clears last frame's paint. Call once, before drawing. */
    begin() {
      canvas.style.display = "";
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (old) ctx.clearRect(old[0], old[1], old[2] - old[0], old[3] - old[1]);
      box = null;
    },
    /** Grows the dirty box. */
    mark(x: number, y: number, pad: number) {
      if (!box) box = [x - pad, y - pad, x + pad, y + pad];
      else {
        box[0] = Math.min(box[0], x - pad);
        box[1] = Math.min(box[1], y - pad);
        box[2] = Math.max(box[2], x + pad);
        box[3] = Math.max(box[3], y + pad);
      }
    },
    end() {
      old = box;
      if (!box) canvas.style.display = "none";
    },
    clear() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      old = box = null;
      canvas.style.display = "none";
    },
  };
  return layer;
}
