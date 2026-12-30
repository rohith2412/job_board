// When the hiring emails' ad (EmailsAd.tsx) may show.

// After someone closes it, it stays away this long.
export const AD_REST_MS = 20 * 60_000;

// Left out: the emails' own pages, signing in and out of things, the admin, and the full-screen notes and dating chat.
const NOT_ON = /^\/(emails|pricing|login|welcome|unsubscribe|admin|notes|n|dating)(\/|$)/;
export const adFits = (pathname: string) => !NOT_ON.test(pathname);

// The job lists and the Salaries pages, which carry the same ad (EmailsListAd.tsx): no pop-up there. A job's own page has it.
const JOB_LIST = /^\/jobs\/?$|^\/jobs\/(internships|new-grad|remote)\/?$|^\/jobs\/(roles|in)\/.|^\/salaries(\/|$)/;
export const popUpFits = (pathname: string) => adFits(pathname) && !JOB_LIST.test(pathname);

// How long until it may show, given when it was last closed (0: now). A time in the future means the device's clock was
// changed, so it's ignored rather than hiding the ad for good.
export function adWait(closedAt: number, now = Date.now()): number {
  if (!Number.isFinite(closedAt) || closedAt <= 0 || closedAt > now) return 0;
  return Math.max(0, closedAt + AD_REST_MS - now);
}

// What to do with the server's answer about this visitor. Only people with a plan are left alone for a while: no
// answer, or emails that aren't on sale yet, says nothing about them, so it asks again.
export function adNext(state: unknown, loaded: boolean): "show" | "rest" | "retry" {
  if (state === "open" || state === "unpaid") return "rest";
  return state === "none" && loaded ? "show" : "retry";
}

// How long until it asks again: 5 seconds, then twice as long each time, up to 5 minutes.
export const adRetry = (failures: number) => Math.min(5_000 * 2 ** failures, 300_000);
