import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startDemoD1 } from "../../scripts/demo-d1.mjs";
import { deleteJobTexts, jobTextEnabled, readJobText, saveJobTexts } from "./job-text";

describe("full job descriptions in D1", () => {
  let errors: ReturnType<typeof vi.spyOn>;
  beforeEach(async () => {
    for (const [k, v] of Object.entries(await startDemoD1())) vi.stubEnv(k, v as string);
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    errors.mockRestore();
  });

  it("saves, reads, replaces and removes texts, as written", async () => {
    const text = `It's "50%" off; DROP TABLE job_text; --\n\nSecond paragraph — 日本語`;
    const rows = Array.from({ length: 45 }, (_, i) => ({ slug: `job-${i}`, text: `${text} ${i}` }));
    expect(await saveJobTexts(rows)).toHaveLength(45);
    expect(await readJobText("job-44")).toBe(`${text} 44`);
    expect(await readJobText("missing")).toBeNull();
    expect(await saveJobTexts([{ slug: "job-1", text: "new" }])).toEqual(["job-1"]);
    expect(await readJobText("job-1")).toBe("new");
    expect(await deleteJobTexts(rows.map((r) => r.slug))).toBe(true);
    expect(await readJobText("job-1")).toBeNull();
    expect(errors).not.toHaveBeenCalled();
  });

  it("is off until it's set up", async () => {
    vi.stubEnv("CLOUDFLARE_D1_TOKEN", "");
    expect(jobTextEnabled()).toBe(false);
    expect(await saveJobTexts([{ slug: "a", text: "b" }])).toEqual([]);
    await expect(readJobText("a")).rejects.toThrow(/set up/);
  });

  it("reports a refusal without trying again, and never prints the token", async () => {
    vi.stubEnv("CLOUDFLARE_D1_TOKEN", "wrong-secret");
    const real = fetch;
    const calls = vi.fn((...a: Parameters<typeof fetch>) => real(...a));
    vi.stubGlobal("fetch", calls);
    expect(await saveJobTexts([{ slug: "a", text: "b" }])).toEqual([]);
    expect(await deleteJobTexts(["a"])).toBe(false);
    expect(calls).toHaveBeenCalledTimes(2);
    expect(errors.mock.calls.flat().join(" ")).toMatch(/403: Authentication error/);
    expect(errors.mock.calls.flat().join(" ")).not.toContain("wrong-secret");
  });

  it("tries once more when Cloudflare hiccups", async () => {
    const real = fetch;
    let n = 0;
    vi.stubGlobal("fetch", (...a: Parameters<typeof fetch>) => (n++ === 0 ? Promise.resolve(new Response("oops", { status: 502 })) : real(...a)));
    expect(await saveJobTexts([{ slug: "a", text: "b" }])).toEqual(["a"]);
    expect(await readJobText("a")).toBe("b");
  });
});
