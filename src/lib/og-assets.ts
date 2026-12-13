import { readFile } from "node:fs/promises";
import path from "node:path";

// Fonts and the logo for the pictures drawn on the server (next/og), loaded once per server instance.

const fontCache = new Map<string, Promise<ArrayBuffer>>();

// A Google font as TTF (the image renderer can't read woff2).
export function googleFont(family: string, weight: number) {
  const key = `${family}:${weight}`;
  let font = fontCache.get(key);
  if (!font) {
    font = (async () => {
      const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)).text();
      const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
      if (!url) throw new Error(`No font file for ${key}`);
      return (await fetch(url)).arrayBuffer();
    })();
    font.catch(() => fontCache.delete(key));
    fontCache.set(key, font);
  }
  return font;
}

export async function interFonts() {
  const [regular, semibold, black] = await Promise.all([googleFont("Inter", 400), googleFont("Inter", 600), googleFont("Inter", 900)]);
  return [
    { name: "Inter", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Inter", data: black, weight: 900 as const, style: "normal" as const },
  ];
}

let logoCache: Promise<string> | null = null;
export function logo() {
  // favicon.png is really a JPEG, so the type comes from the file's first bytes.
  logoCache ??= readFile(path.join(process.cwd(), "public", "favicon.png")).then(
    (b) => `data:${b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : "image/png"};base64,${b.toString("base64")}`,
  );
  return logoCache;
}

let serifCache: Promise<{ name: string; data: ArrayBuffer; weight: 400; style: "normal" | "italic" }[]> | null = null;
// Instrument Serif, upright and italic, as "Serif".
export function instrumentSerif() {
  serifCache ??= (async () => {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1")).text();
    const faces = [...css.matchAll(/font-style: (normal|italic);[\s\S]*?src: url\((.+?)\) format\('(?:opentype|truetype)'\)/g)];
    if (!faces.length) throw new Error("No font file for Instrument Serif");
    return Promise.all(
      faces.map(async ([, style, url]) => ({ name: "Serif", data: await (await fetch(url)).arrayBuffer(), weight: 400 as const, style: style as "normal" | "italic" })),
    );
  })();
  serifCache.catch(() => (serifCache = null));
  return serifCache;
}
