import { describe, expect, it } from "vitest";
import type { FetchResult } from "../fetcher";
import { afterCheck } from "../policy";

const NOW = new Date("2026-12-13T12:00:00Z");
const H = 3_600_000;
const result = (r: Partial<FetchResult>): FetchResult => ({
  outcome: "ok",
  finalUrl: "",
  redirects: [],
  durationMs: 100,
  bytes: 10,
  attempts: 1,
  error: "",
  contentType: "text/html",
  etag: "",
  lastModified: "",
  contentHash: "",
  changed: true,
  ...r,
});
const daily = { status: "active" as const, consecutiveFailures: 0, frequencyHours: 24 };
const wait = (patch: { nextCheckAt: Date }) => (patch.nextCheckAt.getTime() - NOW.getTime()) / H;

describe("afterCheck", () => {
  it("schedules the next check by the company's frequency after a success", () => {
    const p = afterCheck({ ...daily, frequencyHours: 6, consecutiveFailures: 3, status: "failed" }, result({ etag: "e", contentHash: "h" }), NOW);
    expect(p.status).toBe("active");
    expect(p.consecutiveFailures).toBe(0);
    expect(wait(p)).toBe(6);
    expect(p).toMatchObject({ etag: "e", contentHash: "h", lastSuccessfulCheckAt: NOW });
  });

  it("backs off passing errors (30 min, 1 h, 2 h…) and gives up after 5", () => {
    const waits = [0, 1, 2, 3].map((f) => wait(afterCheck({ ...daily, consecutiveFailures: f }, result({ outcome: "timeout" }), NOW)));
    expect(waits).toEqual([0.5, 1, 2, 4]);
    expect(afterCheck({ ...daily, consecutiveFailures: 3 }, result({ outcome: "timeout" }), NOW).status).toBe("active");
    expect(afterCheck({ ...daily, consecutiveFailures: 4 }, result({ outcome: "timeout" }), NOW).status).toBe("failed");
  });

  it("waits at least as long as the site asked", () => {
    expect(wait(afterCheck(daily, result({ outcome: "rate_limited", retryAfterMs: 5 * H }), NOW))).toBe(5);
    expect(wait(afterCheck(daily, result({ outcome: "rate_limited", retryAfterMs: 60_000 }), NOW))).toBe(1);
  });

  it("never gives up on a Workable company because Workable asked us to slow down", () => {
    const refused = result({ outcome: "rate_limited" });
    expect(afterCheck({ ...daily, careerPageType: "workable", consecutiveFailures: 9 }, refused, NOW)).toMatchObject({ status: "active", consecutiveFailures: 10 });
    expect(wait(afterCheck({ ...daily, careerPageType: "workable", consecutiveFailures: 9 }, refused, NOW))).toBe(24);
    expect(afterCheck({ ...daily, careerPageType: "lever", consecutiveFailures: 4 }, refused, NOW).status).toBe("failed");
    expect(afterCheck({ ...daily, careerPageType: "workable", consecutiveFailures: 2 }, result({ outcome: "not_found" }), NOW).status).toBe("failed");
  });

  it("stops pushing a site that blocks us: a day later once, then an admin looks", () => {
    const first = afterCheck(daily, result({ outcome: "blocked" }), NOW);
    expect(first.status).toBe("active");
    expect(wait(first)).toBe(24);
    expect(afterCheck({ ...daily, consecutiveFailures: 1 }, result({ outcome: "blocked" }), NOW).status).toBe("failed");
  });

  it("marks a page robots.txt rules out as failed at once", () => {
    expect(afterCheck(daily, result({ outcome: "robots_disallowed" }), NOW).status).toBe("failed");
  });

  it("keeps a paused company paused", () => {
    expect(afterCheck({ ...daily, status: "paused" }, result({ outcome: "robots_disallowed" }), NOW).status).toBe("paused");
    expect(afterCheck({ ...daily, status: "paused" }, result({}), NOW).status).toBe("paused");
  });

  it("keeps the old validators when the page was unchanged", () => {
    const p = afterCheck(daily, result({ outcome: "not_modified" }), NOW);
    expect(p).not.toHaveProperty("etag");
    expect(p).not.toHaveProperty("contentHash");
  });
});
