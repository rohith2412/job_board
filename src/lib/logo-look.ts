import { cacheLife } from "next/cache";
import sharp from "sharp";

// How a logo has to be drawn to sit on black or on white, and its main color ("" for black and white). Flipping swaps its lights and darks; its
// hues stay.
//   flip: dark ink, or printed on white, so it is flipped on black
//   pale: near-white ink with nothing behind it, so it is flipped on white
//   asis: fine on both
//   card: couldn't be read, so it keeps a white card behind it
export type LogoLook = { draw: "flip" | "pale" | "asis" | "card"; color: string };

const SIZE = 32;
// Smaller pictures look blurry on sharp screens.
const MIN_PIXELS = 96;

// `data` is SIZE by SIZE pixels of red, green, blue and alpha.
export function lookOf(data: Uint8Array): LogoLook {
  let edge = 0;
  let paper = 0;
  let ink = 0;
  let dark = 0;
  let light = 0;
  const sum = [0, 0, 0];
  let weight = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [r, g, b, a] = data.subarray((y * SIZE + x) * 4);
      const solid = a > 128;
      if (x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1) {
        edge++;
        if (solid && Math.min(r, g, b) > 235) paper++;
      }
      if (!solid) continue;
      ink++;
      const bright = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (bright < 70) dark++;
      if (bright > 225) light++;
      const strength = Math.max(r, g, b) - Math.min(r, g, b);
      if (strength < 40) continue;
      weight += strength;
      sum[0] += r * strength;
      sum[1] += g * strength;
      sum[2] += b * strength;
    }
  }
  // Dark ink on nothing vanishes on black. A dark icon with its own background is fine: its mark is light.
  const clear = ink < SIZE * SIZE * 0.7;
  const flip = paper > edge * 0.4 || (clear && dark > ink * 0.6);
  const pale = clear && light > ink * 0.6;
  // Barely any color, as in a black and white logo, counts as none.
  const color = weight > ink * 8 ? sum.map((v) => Math.round(v / weight)).join(" ") : "";
  return { draw: flip ? "flip" : pale ? "pale" : "asis", color };
}

// Read again now and then: a logo that changes keeps its address.
async function readLook(url: string): Promise<LogoLook | null> {
  "use cache";
  cacheLife("weeks");
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Logo answered ${res.status}`);
  const image = sharp(Buffer.from(await res.arrayBuffer()));
  const { format, width, height } = await image.metadata();
  if (format !== "svg" && Math.max(width, height) < MIN_PIXELS) return null;
  const data = await image
    .resize(SIZE, SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer();
  return lookOf(data);
}

// Null for a logo too small to look sharp.
export async function getLogoLook(url: string): Promise<LogoLook | null> {
  try {
    return await readLook(url);
  } catch {
    return { draw: "card", color: "" };
  }
}
