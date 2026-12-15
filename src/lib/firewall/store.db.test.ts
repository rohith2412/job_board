import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";

// The firewall's records in the demo database (npm run test:demo); refuses any other database. Uses days in 2001,
// so it never mixes with real records, and puts the rules back as they were.
const enabled = process.env.DEMO_DB_TESTS === "1";
const NOW = Date.UTC(2001, 0, 10, 17);
const DAY = (d: number) => `2001-01-${String(d).padStart(2, "0")}`;

describe.skipIf(!enabled)("firewall records in the demo database", () => {
  let savedRules: unknown = null;
  const settings = () => mongoose.connection.collection<{ _id: string }>("settings");

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    await (await import("@/lib/mongodb")).connectDB();
    savedRules = await settings().findOne({ _id: "firewall" });
  });

  afterAll(async () => {
    await mongoose.connection.collection("firewall_blocks").deleteMany({ day: /^2001-/ });
    await mongoose.connection.collection<{ _id: string }>("firewall_days").deleteMany({ _id: /^2001-/ });
    if (savedRules) await settings().replaceOne({ _id: "firewall" }, savedRules as { _id: string });
    else await settings().deleteOne({ _id: "firewall" });
    await mongoose.disconnect();
  });

  it("saves reports, adding up repeats, and summarises them for the admin panel", async () => {
    const { saveReport, firewallSummary } = await import("@/lib/firewall-store");
    const at = Date.now();
    const block = (day: number, reason: string, ip: string, count: number, country = "CN", userAgent = "curl/8") => ({ day: DAY(day), reason, ip, area: ip.replace(/\.\d+$/, ""), country, userAgent, path: "/jobs/x", count, first: at, last: at + day });

    await saveReport({
      blocks: [block(9, "tool", "1.2.3.4", 5), block(10, "country", "1.2.3.5", 2, "HK", "Mozilla/5.0"), block(10, "banned: bot trap", "5.6.7.8", 1, "US", "Mozilla/5.0")],
      days: { [DAY(9)]: { requests: 100, blocked: 5, crawlers: {} }, [DAY(10)]: { requests: 50, blocked: 3, crawlers: { googlebot: 7, "bad.name$": 1 } } },
    });
    // The same address, reason and browser name again adds to the count.
    await saveReport({ blocks: [block(9, "tool", "1.2.3.4", 3)], days: { [DAY(9)]: { requests: 10, blocked: 3, crawlers: { googlebot: 2 } } } });

    const s = await firewallSummary(2, NOW);
    expect(s.from).toBe(DAY(9));
    expect(s.requests).toBe(160);
    expect(s.blocked).toBe(11);
    expect(s.addresses).toBe(3);
    expect(s.days).toEqual([
      { day: DAY(9), requests: 110, blocked: 8 },
      { day: DAY(10), requests: 50, blocked: 3 },
    ]);
    expect(s.reasons).toEqual([
      { reason: "tool", count: 8 },
      { reason: "country", count: 2 },
      { reason: "bot trap", count: 1 },
    ]);
    expect(s.topAddresses[0]).toMatchObject({ ip: "1.2.3.4", count: 8, country: "CN", reasons: ["tool"] });
    expect(s.crawlers).toEqual([
      { name: "googlebot", count: 9 },
      { name: "badname", count: 1 },
    ]);
    // Today only.
    expect((await firewallSummary(1, NOW)).blocked).toBe(3);
  });

  it("changes the rules one step at a time, and refuses nonsense", async () => {
    const { changeRules, loadRules } = await import("@/lib/firewall-store");
    await settings().deleteOne({ _id: "firewall" });
    expect(await loadRules()).toEqual({ blockAddresses: [], allowAddresses: [], blockCountries: ["CN", "HK"] });

    await changeRules({ action: "block", value: "203.0.113.0/24" });
    await changeRules({ action: "unblockCountry", value: "hk" });
    await changeRules({ action: "blockCountry", value: "ru" });
    await changeRules({ action: "allow", value: "198.51.100.9" });
    expect(await loadRules()).toEqual({ blockAddresses: ["203.0.113.0/24"], allowAddresses: ["198.51.100.9"], blockCountries: ["RU", "CN"] });

    // Allowing a blocked address unblocks it.
    await changeRules({ action: "allow", value: "203.0.113.0/24" });
    expect((await loadRules()).blockAddresses).toEqual([]);

    expect(await changeRules({ action: "block", value: "not an address" })).toHaveProperty("error");
    expect(await changeRules({ action: "blockCountry", value: "Russia" })).toHaveProperty("error");
  });
});
