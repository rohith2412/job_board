import sharp from "sharp";
import { isAvatar } from "@/lib/avatars";

// Whether a profile picture counts as a real one for feed ranking: an uploaded photo, or a Google photo
// the person set themselves. Nothing, a built-in cartoon avatar, or Google's letter avatar don't count.
// Null when a Google photo couldn't be checked, so the caller can leave the saved answer alone.
export async function hasRealPhoto(image: string | null | undefined): Promise<boolean | null> {
  if (!image || isAvatar(image)) return false;
  if (!/googleusercontent\.com/.test(image)) return /^https?:\/\//.test(image);
  try {
    return !(await isGoogleLetterAvatar(image));
  } catch {
    return null;
  }
}

// Google gives accounts without a photo a generated picture: one solid mid-tone background with a white
// letter (or two) on it. True when `url` is one of those, judged from the pixels, since the URLs look
// the same as real photos. Real photos, logos and dark or white backgrounds don't match.
export async function isGoogleLetterAvatar(url: string): Promise<boolean> {
  if (!/googleusercontent\.com/.test(url)) return false;
  const res = await fetch(url.replace(/=s\d+(-c)?$/, "=s96-c"), { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Photo fetch failed: ${res.status}`);
  const { data } = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(48, 48, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return isLetterAvatarPixels(data);
}

// The check on raw RGB pixels: the most common colour is a mid tone (not near white or black), and
// every other pixel is either that colour or white.
export function isLetterAvatarPixels(rgb: Uint8Array): boolean {
  const px = rgb.length / 3;
  const bins = new Map<number, number>();
  for (let i = 0; i < rgb.length; i += 3) {
    const k = ((rgb[i] >> 4) << 8) | ((rgb[i + 1] >> 4) << 4) | (rgb[i + 2] >> 4);
    bins.set(k, (bins.get(k) ?? 0) + 1);
  }
  let topBin = 0;
  let topCount = 0;
  for (const [k, n] of bins) if (n > topCount) [topBin, topCount] = [k, n];

  // The background's actual colour: the average of the pixels in its bin.
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    const k = ((rgb[i] >> 4) << 8) | ((rgb[i + 1] >> 4) << 4) | (rgb[i + 2] >> 4);
    if (k === topBin) { r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; n++; }
  }
  r /= n; g /= n; b /= n;
  const hi = Math.max(r, g, b);
  if (hi < 60 || Math.min(r, g, b) > 215) return false;

  let background = 0;
  let white = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    const d = Math.hypot(rgb[i] - r, rgb[i + 1] - g, rgb[i + 2] - b);
    if (d < 45) background++;
    else if (Math.min(rgb[i], rgb[i + 1], rgb[i + 2]) > 200) white++;
  }
  // Edges between the letter and the background blend, so a few in-between pixels are allowed.
  return background / px >= 0.6 && background / px < 0.98 && (background + white) / px >= 0.93;
}
