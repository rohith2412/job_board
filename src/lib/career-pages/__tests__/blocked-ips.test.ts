import { describe, expect, it } from "vitest";
import { isBlockedIp } from "@/lib/blocked-ips";
import { clientIp } from "@/lib/visitor";

describe("blocked scrapers", () => {
  it("blocks the Singapore scraper's addresses and nothing else", () => {
    expect(isBlockedIp("43.172.196.203")).toBe(true);
    expect(isBlockedIp("43.173.175.243")).toBe(true);
    for (const ip of ["43.17.1.1", "143.172.1.1", "43.174.0.1", "99.229.10.4", "2607:fea8::1", ""]) expect(isBlockedIp(ip)).toBe(false);
  });

  it("reads the visitor's address from the platform's headers", () => {
    expect(clientIp(new Headers({ "x-real-ip": "43.172.1.2" }))).toBe("43.172.1.2");
    expect(clientIp(new Headers({ "x-forwarded-for": "43.173.9.9, 10.0.0.1" }))).toBe("43.173.9.9");
    expect(clientIp(new Headers())).toBe("");
  });
});
