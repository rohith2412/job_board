// Where a person signed up: from the community feed, or from the job board (everything else).
export type SignupSource = "feed" | "jobs";

export const SIGNUP_SOURCES: SignupSource[] = ["feed", "jobs"];

// The feed's pages; "/" counts too, since reblet.com opens the feed.
const FEED_PATH = /^\/(?:$|feed(?:\/|$)|notifications(?:\/|$)|profile(?:\/|$)|notes(?:\/|$)|n\/)/;

export function signupSourceOf(url?: string | null): SignupSource {
  if (!url) return "jobs";
  try {
    return FEED_PATH.test(new URL(url, "https://www.reblet.com").pathname) ? "feed" : "jobs";
  } catch {
    return "jobs";
  }
}
