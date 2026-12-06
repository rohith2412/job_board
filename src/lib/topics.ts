// Post topics (Reddit-style flair). Shared by the composer, post cards, filters and the API.
export const TOPICS = [
  {
    value: "resources",
    label: "Resources",
    className: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300",
    about: "Study material shared by students and engineers: notes, cheat sheets, LeetCode lists, system design guides, courses and roadmaps for SWE interviews.",
  },
  {
    value: "offer",
    label: "Offer",
    className: "bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-300",
    about: "Software engineering internship and new grad offers: compensation, timelines, return offers and negotiation, shared by the people who got them.",
  },
  {
    value: "interview",
    label: "Interview",
    className: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
    about: "Real SWE interview experiences: phone screens, technical rounds, onsites and behavioral questions at tech companies, and how people prepared.",
  },
  {
    value: "oa",
    label: "OA",
    className: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
    about: "Online assessment experiences: HackerRank, CodeSignal and take-home questions, time limits and tips for passing SWE OAs.",
  },
  {
    value: "question",
    label: "Question",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    about: "Questions about breaking into tech: applications, recruiting timelines, interview prep and choosing between offers, answered by the community.",
  },
  {
    value: "rejection",
    label: "Rejection",
    className: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
    about: "Rejections, ghosting and what people learned from them on the way to a SWE internship or new grad role.",
  },
  {
    value: "resume",
    label: "Resume",
    className: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
    about: "Resume reviews and tips for software engineering internships and new grad roles: bullets, projects, formatting and getting past ATS filters.",
  },
  {
    value: "win",
    label: "Win",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
    about: "Wins worth celebrating: passed OAs, final rounds, first offers and milestones from students and engineers breaking into tech.",
  },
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
  // Study material: notes, cheat sheets, question lists, guides and courses.
  [
    "resources",
    /\b(notes|cheat ?sheets?|study (guide|material|plan|notes)|resources?|roadmap|(study|prep) (list|sheet|doc)|question (list|bank)|(blind|grind|neetcode) ?(75|150|250)?\b|striver|playlist|courses|(free|online|udemy|coursera|youtube) course|tutorial|handbook|slides|pdf|flashcards?|anki|template)\b/i,
  ],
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
