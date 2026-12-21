import { describe, expect, it } from "vitest";
import { resolveRobots } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import robots from "./robots";

// The groups of robots.txt as a crawler reads them: the agents named, then what they may not open.
function groups(text: string) {
  const out: { agents: string[]; disallow: string[] }[] = [];
  let last = "";
  for (const line of text.split("\n")) {
    const [key, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (/^user-agent$/i.test(key)) {
      if (last !== "agent") out.push({ agents: [], disallow: [] });
      out.at(-1)!.agents.push(value.toLowerCase());
      last = "agent";
    } else if (/^disallow$/i.test(key)) {
      out.at(-1)?.disallow.push(value);
      last = "rule";
    } else if (key.trim()) last = "rule";
  }
  return out;
}
// The group a crawler follows: the one naming it, otherwise the "*" one.
const rulesFor = (agent: string) => {
  const all = groups(resolveRobots(robots()));
  return (all.find((g) => g.agents.includes(agent.toLowerCase())) ?? all.find((g) => g.agents.includes("*")))!.disallow;
};

describe("robots.txt", () => {
  it("lets search engines and AI search crawlers read the job pages", () => {
    for (const bot of ["Googlebot", "Bingbot", "Applebot", "DuckDuckBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "meta-webindexer"]) {
      expect(rulesFor(bot), bot).not.toContain("/");
    }
  });
  it("keeps every crawler it lets in out of the private pages and the bot trap", () => {
    for (const bot of ["Googlebot", "meta-webindexer", "SomeNewBot"]) expect(rulesFor(bot), bot).toEqual(expect.arrayContaining(["/admin", "/api/", "/internal/"]));
  });
  it("asks Meta's search crawler to slow down", () => {
    expect(resolveRobots(robots())).toMatch(/User-Agent: meta-webindexer\nAllow: \/\n(Disallow: .*\n)+Crawl-delay: 15/);
  });
  it("keeps out crawlers that send no visitors", () => {
    for (const bot of ["GPTBot", "ClaudeBot", "AhrefsBot", "Amazonbot", "meta-externalagent", "GoogleOther"]) {
      expect(rulesFor(bot), bot).toEqual(["/"]);
    }
  });
});
