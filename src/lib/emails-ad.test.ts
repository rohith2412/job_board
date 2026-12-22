import { describe, expect, it } from "vitest";
import { AD_REST_MS, adFits, adWait } from "./emails-ad";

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
});
