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

// Picks a topic from what a post says, so posts are filed without the author choosing one.
// Checked in order: a post about an interview that ends in a question is filed under Interview, not Question.
const TOPIC_RULES: [Topic, RegExp][] = [
  ["offer", /\b(got|get|received|accepted|signed|landed|have|had)\b[^.!?\n]{0,40}\boffers?\b|\b(return|verbal|written|competing) offers?\b|\boffers? (from|letter|call|deadline)\b|\bnegotiat(e|ed|ing|ion)\b/i],
  ["rejection", /\breject(ed|ion|ions)?\b|\bunfortunately\b|\bghosted\b|\bdidn'?t (get|make|pass) (it|the|through)\b|\bnot moving forward\b|\bno luck\b/i],
  ["oa", /\bOAs?\b|\bonline assessments?\b|\bhackerrank\b|\bcodesignal\b|\bcodility\b|\bcoding (assessment|challenge|test)s?\b|\btake-?home\b/i],
  ["interview", /\binterview(s|ed|ing)?\b|\bon-?sites?\b|\bphone screens?\b|\btechnical screens?\b|\bsuper ?day\b|\bfinal rounds?\b|\bbehaviou?ral\b|\bmock\b|\bleetcode\b/i],
  ["resume", /\bresumes?\b|\brésumés?\b|\bCVs?\b|\bcover letters?\b|\bportfolio\b/i],
  ["win", /\b(landed|passed|cleared|accepted|finally|made it|got (in|the job|the role|the internship)|moved (on )?to the (next|final))\b|\bwin\b|🎉/i],
];
const QUESTION = /\?\s*$|^(how|what|which|when|where|why|should|does|do|is|are|can|could|would|anyone|any)\b/im;

export function classifyTopic(text: string): Topic | null {
  for (const [topic, rule] of TOPIC_RULES) if (rule.test(text)) return topic;
  return QUESTION.test(text.trim()) ? "question" : null;
}
