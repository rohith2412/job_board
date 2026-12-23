import { describe, expect, it } from "vitest";
import { isNodeAbortBug } from "../crash-guard";

const thrown = (err: Error, at: string) => Object.assign(err, { stack: `${err.name}: ${err.message}\n    at ${at}` });

describe("isNodeAbortBug", () => {
  it("knows the error that stopped the run of 2026-12-22", () => {
    const err = thrown(new TypeError("Cannot read properties of undefined (reading 'error')"), "abortFetch (node:internal/deps/undici/undici:12867:20)");
    expect(isNodeAbortBug(err)).toBe(true);
  });
  it("leaves every other error alone", () => {
    expect(isNodeAbortBug(thrown(new TypeError("Cannot read properties of undefined (reading 'error')"), "checkCompany (src/lib/career-pages/check.ts:10:5)"))).toBe(false);
    expect(isNodeAbortBug(thrown(new TypeError("fetch failed"), "abortFetch (node:internal/deps/undici/undici:12867:20)"))).toBe(false);
    expect(isNodeAbortBug("reading 'error'")).toBe(false);
  });
});
