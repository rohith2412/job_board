import { describe, expect, it } from "vitest";
import { listedAt } from "../jobs";

describe("listedAt", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  it("uses the company's posting date", () => {
    expect(listedAt(new Date("2026-12-17T08:00:00Z"), now).toISOString()).toBe("2026-12-17T08:00:00.000Z");
  });
  it("falls back to now when the date is missing, broken or in the future", () => {
    for (const d of [null, undefined, new Date("nope"), new Date("2026-12-19T00:00:00Z")]) expect(listedAt(d, now)).toEqual(now);
  });
});
