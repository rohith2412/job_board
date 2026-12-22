// When the hiring emails' ad (EmailsAd.tsx) may show.

// After someone closes it, it stays away this long.
export const AD_REST_MS = 20 * 60_000;

// Left out: the emails' own pages, signing in and out of things, the admin, and the full-screen notes and dating chat.
const NOT_ON = /^\/(emails|pricing|login|welcome|unsubscribe|admin|notes|n|dating)(\/|$)/;
export const adFits = (pathname: string) => !NOT_ON.test(pathname);

// How long until it may show, given when it was last closed (0: now). A time in the future means the device's clock was
// changed, so it's ignored rather than hiding the ad for good.
export function adWait(closedAt: number, now = Date.now()): number {
  if (!Number.isFinite(closedAt) || closedAt <= 0 || closedAt > now) return 0;
  return Math.max(0, closedAt + AD_REST_MS - now);
}
