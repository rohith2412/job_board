// How senior a job is, read from its title: companies' listings don't say it any other way. Each job falls in one
// level, checked in this order: internships (left to the Job type filter), then manager and above, senior, entry
// level, and mid level for everything else.

export const JOB_LEVELS = ["Entry level", "Mid level", "Senior", "Manager & above"] as const;
export type JobLevel = (typeof JOB_LEVELS)[number];

const INTERN = /\bintern(ship)?s?\b|\bco-?op\b/i;
const MANAGER = /\b(manager|director|head of|vice president|vp|chief|cto|ceo|cfo|coo)\b/i;
const SENIOR = /\b(senior|sr\.?|staff|principal|lead|distinguished|fellow)\b|\b(III|IV)\b|\blevel [3-9]\b/i;
const ENTRY =
  /\b(new ?grad(uate)?s?|graduate|entry[- ]level|junior|jr\.?|early[- ]career|university|campus|apprentice(ship)?|associate)\b|\b(engineer|developer|analyst|scientist|specialist|designer|consultant|technician|representative)\s+(I|1)\b(?!\s*[I1])/i;

const not = (re: RegExp) => ({ title: { $not: re } });
const has = (re: RegExp) => ({ title: { $regex: re } });

// The database condition for one level.
function levelCondition(level: JobLevel): Record<string, unknown> {
  const notIntern = [{ experienceType: { $ne: "Internship" } }, not(INTERN)];
  switch (level) {
    case "Manager & above":
      return { $and: [...notIntern, has(MANAGER)] };
    case "Senior":
      return { $and: [...notIntern, not(MANAGER), has(SENIOR)] };
    case "Entry level":
      return { $and: [...notIntern, not(MANAGER), not(SENIOR), has(ENTRY)] };
    case "Mid level":
      return { $and: [...notIntern, not(MANAGER), not(SENIOR), not(ENTRY)] };
  }
}

// The database condition for internships, the ones no level counts.
export const internCondition = { $or: [{ experienceType: "Internship" }, has(INTERN)] };

// Jobs in any of the chosen levels; unknown names are ignored. Null when none is chosen.
export function levelsCondition(levels: string[]): Record<string, unknown> | null {
  const chosen = JOB_LEVELS.filter((l) => levels.includes(l));
  if (!chosen.length) return null;
  return chosen.length === 1 ? levelCondition(chosen[0]) : { $or: chosen.map(levelCondition) };
}

// The level of one title, the same way the database condition decides it (for tests and labels).
export function levelOf(title: string, experienceType = ""): JobLevel | "Internship" {
  if (experienceType === "Internship" || INTERN.test(title)) return "Internship";
  if (MANAGER.test(title)) return "Manager & above";
  if (SENIOR.test(title)) return "Senior";
  if (ENTRY.test(title)) return "Entry level";
  return "Mid level";
}
