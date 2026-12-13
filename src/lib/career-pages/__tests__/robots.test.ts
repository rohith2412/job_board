import { beforeEach, describe, expect, it } from "vitest";
import { clearRobotsCache, isAllowed, parseRobots, robotsVerdict } from "../robots";
import { fakeDeps } from "./fakes";

describe("parseRobots and isAllowed", () => {
  const text = `
# comment
User-agent: *
Disallow: /private
Allow: /private/jobs
Disallow: /*.pdf$
Crawl-delay: 5

User-agent: BadBot
Disallow: /
`;
  const robots = parseRobots(text);

  it("uses the * group when none names us", () => {
    expect(isAllowed(robots, "https://acme.io/careers")).toBe(true);
    expect(isAllowed(robots, "https://acme.io/private/x")).toBe(false);
    expect(robots.crawlDelaySec).toBe(5);
  });

  it("lets the longest matching rule win", () => {
    expect(isAllowed(robots, "https://acme.io/private/jobs/123")).toBe(true);
  });

  it("understands * and $", () => {
    expect(isAllowed(robots, "https://acme.io/files/handbook.pdf")).toBe(false);
    expect(isAllowed(robots, "https://acme.io/files/handbook.pdf?x=1")).toBe(true);
  });

  it("uses the group that names us, and combines repeated ones", () => {
    const named = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: RebletJobsBot\nAllow: /careers\nDisallow: /\n\nuser-agent: rebletjobsbot\nAllow: /jobs\n");
    expect(isAllowed(named, "https://acme.io/careers")).toBe(true);
    expect(isAllowed(named, "https://acme.io/jobs/1")).toBe(true);
    expect(isAllowed(named, "https://acme.io/about")).toBe(false);
  });

  it("shares rules between user-agent lines of one group, and an empty Disallow allows everything", () => {
    const shared = parseRobots("User-agent: foo\nUser-agent: *\nDisallow:\n");
    expect(isAllowed(shared, "https://acme.io/anything")).toBe(true);
  });

  it("always allows robots.txt itself", () => {
    expect(isAllowed(parseRobots("User-agent: *\nDisallow: /"), "https://acme.io/robots.txt")).toBe(true);
  });
});

describe("robotsVerdict", () => {
  beforeEach(clearRobotsCache);

  it("allows everything when there's no robots.txt", async () => {
    const { deps } = fakeDeps({});
    expect(await robotsVerdict("https://acme.io/careers", deps)).toEqual({ allowed: true, crawlDelaySec: null });
  });

  it("treats a site that can't serve robots.txt as closed for now", async () => {
    const { deps } = fakeDeps({ "https://acme.io/robots.txt": () => new Response("oops", { status: 503 }) });
    const v = await robotsVerdict("https://acme.io/careers", deps);
    expect(!v.allowed && v.reason).toBe("robots_unavailable");
  });

  it("says no when robots.txt asks bots to stay out, and asks only once per site", async () => {
    const { deps, calls } = fakeDeps({ "https://acme.io/robots.txt": () => new Response("User-agent: *\nDisallow: /careers") });
    const a = await robotsVerdict("https://acme.io/careers", deps);
    const b = await robotsVerdict("https://acme.io/careers/eng", deps);
    expect(!a.allowed && a.reason).toBe("robots_disallowed");
    expect(!b.allowed && b.reason).toBe("robots_disallowed");
    expect(calls.filter((c) => c.url.endsWith("/robots.txt"))).toHaveLength(1);
  });
});
