// Post topics (Reddit-style flair). Shared by the composer, post cards, filters and the API.
export const TOPICS = [
  { value: "offer", label: "Offer", className: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300" },
  { value: "interview", label: "Interview", className: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" },
  { value: "oa", label: "OA", className: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300" },
  { value: "question", label: "Question", className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  { value: "rejection", label: "Rejection", className: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300" },
  { value: "resume", label: "Resume", className: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300" },
  { value: "win", label: "Win", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
] as const;

export type Topic = (typeof TOPICS)[number]["value"];

export function isTopic(v: unknown): v is Topic {
  return TOPICS.some((t) => t.value === v);
}

export function topicOf(v?: string | null) {
  return TOPICS.find((t) => t.value === v) ?? null;
}
