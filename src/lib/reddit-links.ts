// Links and eligibility rules for Reddit drafts, safe to use in the browser (no database code).
export type RedditDraftInput = { subreddit: string; title: string; body: string };

export const rulesUrl = (subreddit: string) => `https://www.reddit.com/r/${subreddit}/about/rules`;

// Reddit's own post form with the title and text filled in. The admin checks it there and presses Post.
export function redditSubmitUrl(d: RedditDraftInput) {
  const q = new URLSearchParams({ type: "TEXT", title: d.title, text: d.body });
  return `https://www.reddit.com/r/${d.subreddit}/submit?${q.toString()}`;
}

// What a subreddit is known to require before it accepts a post. Most subreddits keep their limits secret, so
// these come from bot messages the admin got, or from posting there successfully.
export type SubRequirement = {
  subreddit: string;
  minCommentKarma?: number;
  minAccountDays?: number;
  // Removed or blocked without a clear limit: ask the moderators before posting again.
  askModsFirst?: boolean;
  // The subreddit's rules ban promotion, so posts with a Reblet link don't belong there.
  noPromotion?: boolean;
  // A post went through here before.
  postedOk?: boolean;
  note?: string;
};

export type AccountStats = { commentKarma?: number; accountCreatedAt?: string | Date; statsUpdatedAt?: string | Date };

// Known before anything was saved: r/cscareerquestions' bot said so, and r/csMajors removed two Reblet posts.
export const KNOWN_REQUIREMENTS: SubRequirement[] = [
  { subreddit: "cscareerquestions", minCommentKarma: 100, note: "Its bot blocks posts from accounts with under 100 sitewide comment karma." },
  { subreddit: "csMajors", askModsFirst: true, note: "The moderators removed two earlier Reblet posts here. Ask them through modmail before posting again." },
  { subreddit: "Indian_Academia", noPromotion: true, note: "Rule 6 says surveys and promotions aren't allowed, and posts need your qualifications in the title and body." },
];

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// Saved requirements replace the built-in ones for the same subreddit.
export function mergeRequirements(saved: SubRequirement[] = []) {
  return [...saved, ...KNOWN_REQUIREMENTS.filter((k) => !saved.some((s) => same(s.subreddit, k.subreddit)))];
}

export const accountAgeDays = (account?: AccountStats) =>
  account?.accountCreatedAt ? Math.floor((Date.now() - new Date(account.accountCreatedAt).getTime()) / 86_400_000) : undefined;

export type EligibilityState = "ready" | "unknown" | "not-yet" | "ask-mods" | "no-promo" | "no-stats";
export type Eligibility = { state: EligibilityState; label: string; postable: boolean };

// Whether the admin can post in a subreddit now. "postable" is false only when a known limit isn't met (or can't
// be checked yet) or the moderators should be asked first; subreddits with nothing known stay postable.
export function eligibility(subreddit: string, account: AccountStats | undefined, requirements: SubRequirement[]): Eligibility {
  const req = requirements.find((r) => same(r.subreddit, subreddit));
  if (!req) return { state: "unknown", label: "Unknown, check the rules", postable: true };
  if (req.noPromotion) return { state: "no-promo", label: "No promotion allowed here", postable: false };
  if (req.askModsFirst) return { state: "ask-mods", label: "Ask the mods first", postable: false };

  const missing: string[] = [];
  let needsStats = false;
  if (req.minCommentKarma) {
    if (account?.commentKarma === undefined) needsStats = true;
    else if (account.commentKarma < req.minCommentKarma) missing.push(`${req.minCommentKarma} comment karma, you have ${account.commentKarma}`);
  }
  if (req.minAccountDays) {
    const age = accountAgeDays(account);
    if (age === undefined) needsStats = true;
    else if (age < req.minAccountDays) missing.push(`an account ${req.minAccountDays} days old, yours is ${age}`);
  }
  if (missing.length) return { state: "not-yet", label: `Not yet, needs ${missing.join(" and ")}`, postable: false };
  if (needsStats) return { state: "no-stats", label: "Add your karma and account age to check", postable: false };
  return { state: "ready", label: req.postedOk ? "Ready, you've posted here before" : "Ready", postable: true };
}

// Reads the limits out of a subreddit bot's removal message, like "minimum sitewide comment karma requirement of
// 100" or "account must be at least 30 days old".
export function parseBotMessage(text: string): { minCommentKarma?: number; minAccountDays?: number } {
  const num = (s: string) => Number(s.replace(/,/g, ""));
  const out: { minCommentKarma?: number; minAccountDays?: number } = {};
  // "50 combined karma" first, then "karma requirement of 100", skipping a number that belongs to the account age.
  const after = /karma([^.\d]{0,40}?)(\d[\d,]*)/i.exec(text);
  const karma =
    /(\d[\d,]*)\s+(?:\w+\s+){0,2}karma/i.exec(text) ??
    (after && !/account|age|old|day|week|month|year/i.test(after[1]) ? [after[0], after[2]] : null);
  if (karma) out.minCommentKarma = num(karma[1]);
  const age =
    /(\d[\d,]*)\s*(day|week|month|year)s?\s*old/i.exec(text) ??
    /account[^.\d]{0,60}?(\d[\d,]*)\s*(day|week|month|year)s?/i.exec(text);
  if (age) {
    const per = { day: 1, week: 7, month: 30, year: 365 }[age[2].toLowerCase() as "day"];
    out.minAccountDays = num(age[1]) * per;
  }
  return out;
}

export const SUBREDDIT_NAME = /^[A-Za-z0-9_]{2,21}$/;
