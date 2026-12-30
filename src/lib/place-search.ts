// The location box on the jobs pages: which places fit what's been typed so far.

// A place as the filter knows it, and a state's or province's two letters ("Texas", "TX").
export type PlaceName = [name: string, code?: string];

// What people type for a place that is written another way in the list.
export const ALSO: Record<string, string> = {
  us: "United States", usa: "United States", america: "United States",
  uk: "United Kingdom", britain: "United Kingdom", "great britain": "United Kingdom", england: "United Kingdom",
  uae: "United Arab Emirates", holland: "Netherlands",
  nyc: "New York, NY", "new york city": "New York, NY", sf: "San Francisco, CA", la: "Los Angeles, CA", dc: "Washington, DC",
};

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// The best fits first: a short form ("TX", "uk"), then names that start with it, then names with a later word that does
// ("york"). Within each, the order they came in, which is most jobs first.
export function searchPlaces(places: PlaceName[], typed: string, limit = 12): string[] {
  const q = fold(typed);
  if (!q) return [];
  const groups: string[][] = [[], [], []];
  for (const [name, code] of places) {
    const n = fold(name);
    const at = ALSO[q] === name || code?.toLowerCase() === q ? 0 : n.startsWith(q) ? 1 : ` ${n}`.includes(` ${q}`) ? 2 : -1;
    if (at >= 0) groups[at].push(name);
  }
  return groups.flat().slice(0, limit);
}
