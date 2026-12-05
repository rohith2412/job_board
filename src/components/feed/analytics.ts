// Shared by the analytics page and the post analytics card.

export type Metric = "impressions" | "views" | "profileViews" | "likes" | "comments" | "saves" | "followers";
export type DayRow = { day: string } & Record<Metric, number>;
export type PostRow = {
  id: string;
  text: string;
  image: string;
  createdAt: string;
  impressions: number;
  views: number;
  likes: number;
  comments: number;
  saves: number;
  engagementRate: number | null;
};
export type Analytics = {
  days: number;
  totals: Record<Metric, { value: number; previous: number }>;
  series: DayRow[];
  followers: number;
  following: number;
  postCount: number;
  postsInRange: number;
  trackingSince: string | null;
  posts: PostRow[];
};

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en");

export const fmt = (n: number) => (n >= 10_000 ? compact.format(n) : whole.format(n));
export const pct = (n: number) => `${(n * 100).toFixed(n >= 0.1 ? 0 : 1)}%`;

// Change against the previous period; null when there's nothing to compare with.
export function change(value: number, previous: number): number | null {
  if (!previous) return value ? null : 0;
  return (value - previous) / previous;
}

export function dayLabel(day: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}
