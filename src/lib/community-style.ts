// Each community gets one solid colour, picked from its name, used for its cover band and initial tile.
// Full class strings, so Tailwind sees them.
const TONES = [
  { cover: "bg-emerald-600", tile: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200" },
  { cover: "bg-sky-600", tile: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200" },
  { cover: "bg-violet-600", tile: "bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200" },
  { cover: "bg-amber-500", tile: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200" },
  { cover: "bg-rose-600", tile: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200" },
  { cover: "bg-teal-600", tile: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200" },
  { cover: "bg-indigo-600", tile: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200" },
  { cover: "bg-orange-600", tile: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
] as const;

export function communityTone(name: string) {
  let h = 0;
  for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export function communityInitial(name: string) {
  return (name.match(/[A-Za-z0-9]/)?.[0] ?? "#").toUpperCase();
}
