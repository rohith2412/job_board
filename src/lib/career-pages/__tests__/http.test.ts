import { describe, expect, it } from "vitest";
import { isPrivateAddress, safeGet } from "../http";
import { fakeDeps, html } from "./fakes";

describe("isPrivateAddress", () => {
  it.each(["10.1.2.3", "127.0.0.1", "169.254.169.254", "172.20.0.1", "192.168.0.10", "100.64.1.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "nonsense"])("%s is private", (ip) => {
    expect(isPrivateAddress(ip)).toBe(true);
  });
  it.each(["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700::6810:84e5"])("%s is public", (ip) => {
    expect(isPrivateAddress(ip)).toBe(false);
  });
});

describe("safeGet", () => {
  it("follows redirects and reports where it ended up", async () => {
    const { deps } = fakeDeps({
      "https://acme.io/careers": () => new Response(null, { status: 301, headers: { location: "/jobs" } }),
      "https://acme.io/jobs": () => html("<h1>Jobs</h1>"),
    });
    const r = await safeGet("https://acme.io/careers", {}, deps);
    expect(r.ok && r.status).toBe(200);
    expect(r.finalUrl).toBe("https://acme.io/jobs");
    expect(r.redirects).toEqual(["https://acme.io/jobs"]);
  });

  it("won't follow a redirect to a private network or a host that resolves to one", async () => {
    const { deps } = fakeDeps(
      {
        "https://acme.io/a": () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest/meta-data" } }),
        "https://acme.io/b": () => new Response(null, { status: 302, headers: { location: "https://sneaky.example-company.com/" } }),
      },
      { ips: { "sneaky.example-company.com": ["10.0.0.5"] } }
    );
    const a = await safeGet("https://acme.io/a", {}, deps);
    expect(!a.ok && a.reason).toBe("unsafe_target");
    const b = await safeGet("https://acme.io/b", {}, deps);
    expect(!b.ok && b.reason).toBe("unsafe_target");
  });

  it("stops after too many redirects", async () => {
    const { deps } = fakeDeps({ "https://acme.io/loop": () => new Response(null, { status: 302, headers: { location: "/loop" } }) });
    const r = await safeGet("https://acme.io/loop", { maxRedirects: 3 }, deps);
    expect(!r.ok && r.reason).toBe("too_many_redirects");
  });

  it("refuses a body over the size limit", async () => {
    const { deps } = fakeDeps({ "https://acme.io/big": () => html("x".repeat(2000)) });
    const r = await safeGet("https://acme.io/big", { maxBytes: 1000 }, deps);
    expect(!r.ok && r.reason).toBe("too_large");
  });

  it("gives up on a page that starts and never finishes, even when nothing ends its body", async () => {
    const { deps } = fakeDeps({ "https://acme.io/stuck": () => new Response(new ReadableStream({ start: (c) => c.enqueue(new Uint8Array([60])) })) });
    const r = await safeGet("https://acme.io/stuck", { timeoutMs: 50 }, deps);
    expect(!r.ok && r.reason).toBe("timeout");
  });

  it("reports a failed connection as a network error", async () => {
    const { deps } = fakeDeps({
      "https://acme.io/down": () => {
        throw new TypeError("fetch failed");
      },
    });
    const r = await safeGet("https://acme.io/down", {}, deps);
    expect(!r.ok && r.reason).toBe("network_error");
  });
});
