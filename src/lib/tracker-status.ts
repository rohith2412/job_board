// The stages of an application in the job tracker. "" means not applied yet.
export const TRACKER_STATUSES = [
  { value: "applied", label: "Applied" },
  { value: "oa", label: "Assessment" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
] as const;

export type TrackerStatus = "" | (typeof TRACKER_STATUSES)[number]["value"];

export function isTrackerStatus(v: unknown): v is TrackerStatus {
  return v === "" || TRACKER_STATUSES.some((s) => s.value === v);
}

export const TRACKER_NOTE_MAX = 1000;

// "Summer 2027", "Fall 2026"... when the title names one.
export function seasonOf(title: string): string {
  const m = title.match(/\b(summer|fall|autumn|winter|spring)\s*[-'’]?\s*(20)?(\d{2})\b/i);
  if (!m) return "";
  const season = m[1].toLowerCase() === "autumn" ? "Fall" : m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
  return `${season} 20${m[3]}`;
}
