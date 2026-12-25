import { CLEAR, DEFAULT_LOOK, PALETTE, resolveInk, type Look } from "./palette";

export const SIZE = 32;

type Point = readonly [number, number];

/** Three or four inks, light to dark. */
type Tones = string;

/**
 * A 32x32 grid of inks with a few raster helpers. Shapes are filled by testing
 * pixel centers, so a circle centered on a whole number is an even number of
 * pixels wide and stays symmetrical.
 */
export class Canvas {
  readonly px: string[] = new Array<string>(SIZE * SIZE).fill(CLEAR);

  get(x: number, y: number): string {
    return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? CLEAR : this.px[y * SIZE + x];
  }

  set(x: number, y: number, ink: string): this {
    if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) this.px[y * SIZE + x] = ink;
    return this;
  }

  /** Paints every pixel where `inside` holds. The ink may depend on the pixel. */
  fill(inside: (x: number, y: number) => boolean, ink: string | ((x: number, y: number) => string)): this {
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        if (inside(x + 0.5, y + 0.5)) this.set(x, y, typeof ink === "string" ? ink : ink(x + 0.5, y + 0.5));
    return this;
  }

  rect(x: number, y: number, w: number, h: number, ink: string): this {
    return this.fill((px, py) => px > x && px < x + w && py > y && py < y + h, ink);
  }

  /** A rectangle without its four corner pixels. */
  roundRect(x: number, y: number, w: number, h: number, ink: string): this {
    return this.rect(x + 1, y, w - 2, h, ink).rect(x, y + 1, w, h - 2, ink);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, ink: string): this {
    return this.fill((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, ink);
  }

  /** Rows of the given half-widths, centered on x = cx: precise control over curved silhouettes. */
  stack(cx: number, y: number, halfWidths: readonly number[], ink: string): this {
    halfWidths.forEach((half, i) => this.rect(cx - half, y + i, half * 2, 1, ink));
    return this;
  }

  disc(cx: number, cy: number, r: number, ink: string): this {
    return this.ellipse(cx, cy, r, r, ink);
  }

  /** A lit sphere in clean bands: the light sits up and to the left. */
  ball(cx: number, cy: number, rx: number, ry: number, tones: Tones): this {
    return this.fill(
      (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
      (x, y) => {
        const d = Math.hypot((x - cx) / rx + 0.38, (y - cy) / ry + 0.42);
        const band = d < 0.36 ? 0 : d < 0.98 ? 1 : d < 1.32 ? 2 : 3;
        return tones[Math.min(band, tones.length - 1)];
      },
    );
  }

  /** Even-odd polygon fill. */
  poly(points: readonly Point[], ink: string): this {
    return this.fill((x, y) => {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }, ink);
  }

  /** Bresenham line with a square brush. */
  line(x0: number, y0: number, x1: number, y1: number, ink: string, brush = 1): this {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let x = x0, y = y0; ; ) {
      for (let by = 0; by < brush; by++) for (let bx = 0; bx < brush; bx++) this.set(x + bx, y + by, ink);
      if (x === x1 && y === y1) return this;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }

  /** Draws an ASCII grid. "." leaves the pixel as it is. */
  stamp(x: number, y: number, rows: readonly string[]): this {
    rows.forEach((row, dy) => {
      [...row].forEach((ink, dx) => {
        if (ink !== CLEAR) this.set(x + dx, y + dy, ink);
      });
    });
    return this;
  }

  /** Copies the left half onto the right half. `swap` maps lit inks to shaded ones. */
  mirror(swap: Record<string, string> = {}): this {
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE / 2; x++) {
        const ink = this.get(x, y);
        this.set(SIZE - 1 - x, y, swap[ink] ?? ink);
      }
    return this;
  }

  /** Repaints pixels of one ink that satisfy `where`. */
  recolor(from: string, to: string, where: (x: number, y: number) => boolean = () => true): this {
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) if (this.get(x, y) === from && where(x, y)) this.set(x, y, to);
    return this;
  }

  /**
   * Directional light on a flat area of `base`: pixels on its top/left border
   * turn `hi`, those on its bottom/right border turn `lo`.
   */
  light(base: string, hi: string | null, lo: string | null, loWidth = 1): this {
    const before = [...this.px];
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? CLEAR : before[y * SIZE + x]);
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        if (at(x, y) !== base) continue;
        let dark = false;
        for (let n = 1; n <= loWidth; n++) dark ||= at(x + n, y) !== base || at(x, y + n) !== base;
        if (dark && lo) this.set(x, y, lo);
        else if (hi && (at(x - 1, y) !== base || at(x, y - 1) !== base)) this.set(x, y, hi);
      }
    return this;
  }

  /** One-pixel outline around everything drawn so far; `lit` is used on the top left side. */
  outline(ink = "k", lit = "K"): this {
    const before = [...this.px];
    const solid = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < SIZE && y < SIZE && before[y * SIZE + x] !== CLEAR;
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        if (solid(x, y)) continue;
        const above = solid(x, y - 1);
        const left = solid(x - 1, y);
        const facesLight = solid(x + 1, y) || solid(x, y + 1);
        if (above || left) this.set(x, y, ink);
        else if (facesLight) this.set(x, y, lit);
      }
    return this;
  }

  /** Draws a separate part, outlines it, and lays it on top of this canvas. */
  part(draw: (part: Canvas) => void, options: { outline?: boolean } = {}): this {
    const layer = new Canvas();
    draw(layer);
    if (options.outline !== false) layer.outline();
    return this.blit(layer);
  }

  blit(layer: Canvas, dx = 0, dy = 0): this {
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const ink = layer.get(x, y);
        if (ink !== CLEAR) this.set(x + dx, y + dy, ink);
      }
    return this;
  }

  toRgba(look: Look = DEFAULT_LOOK): Uint8Array {
    const out = new Uint8Array(SIZE * SIZE * 4);
    this.px.forEach((ink, i) => {
      if (ink !== CLEAR) out.set([...PALETTE[resolveInk(ink, look)], 255], i * 4);
    });
    return out;
  }
}

export type Drawing = () => Canvas;
