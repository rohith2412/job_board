import { describe, expect, it } from "vitest";
import { AD_REST_MS, adFits, adNext, adRetry, adWait, popUpFits } from "./emails-ad";

const NOW = Date.UTC(2026, 11, 22, 12);

describe("the hiring emails ad", () => {
  it("shows at once to someone who never closed it", () => {
    expect(adWait(0, NOW)).toBe(0);
    expect(adWait(NaN, NOW)).toBe(0);
  });

  it("stays away for 20 minutes after it's closed, then comes back", () => {
    expect(AD_REST_MS).toBe(1_200_000);
    expect(adWait(NOW, NOW)).toBe(AD_REST_MS);
    expect(adWait(NOW - 19 * 60_000, NOW)).toBe(60_000);
    expect(adWait(NOW - AD_REST_MS, NOW)).toBe(0);
  });

  it("isn't hidden for good by a clock that was set back", () => {
    expect(adWait(NOW + 86_400_000, NOW)).toBe(0);
  });

  it("shows across the site, but not where it sells itself or gets in the way", () => {
    for (const p of ["/", "/jobs", "/jobs/some-job", "/companies", "/blog/a", "/feed", "/news"]) expect(adFits(p), p).toBe(true);
    for (const p of ["/emails", "/pricing", "/login", "/admin", "/admin/team", "/notes", "/n/abc", "/dating/chat"]) expect(adFits(p), p).toBe(false);
  });

  it("doesn't pop up over the job lists, which show the same ad", () => {
    for (const p of ["/jobs", "/jobs/internships", "/jobs/new-grad", "/jobs/remote", "/jobs/roles/data", "/jobs/roles/data/texas", "/jobs/in/canada", "/salaries", "/salaries/software-engineer"]) expect(popUpFits(p), p).toBe(false);
    for (const p of ["/", "/jobs/some-job", "/jobs/remote-support-agent-at-acme", "/jobs/in", "/jobs/roles", "/feed"]) expect(popUpFits(p), p).toBe(true);
    expect(popUpFits("/pricing")).toBe(false);
  });

  it("shows to people without a plan and leaves people with one alone", () => {
    expect(adNext("none", true)).toBe("show");
    expect(adNext("open", true)).toBe("rest");
    expect(adNext("unpaid", true)).toBe("rest");
  });

  it("asks again after a failed request, a failed download, or while not on sale", () => {
    expect(adNext(null, true)).toBe("retry");
    expect(adNext("none", false)).toBe("retry");
    expect(adNext("hidden", true)).toBe("retry");
    expect([0, 1, 2, 20].map(adRetry)).toEqual([5_000, 10_000, 20_000, 300_000]);
  });
});
