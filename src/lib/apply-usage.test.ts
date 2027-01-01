import { describe, expect, it } from "vitest";
import { left, NO_USAGE, nextDay, reliableSites, takePass, spendPass, type Usage } from "./apply-usage";

const NOW = Date.UTC(2027, 0, 15, 12), DAY = 86_400_000;
const ask = (id: string, browser = "b") => ({ id, browser, host: "jobs.ashbyhq.com" });
const start: Usage = { ...NO_USAGE, browser: "b" };
const send = (u: Usage, id: string, tier: "free" | "premium" = "free", now = NOW) => spendPass(takePass(u, tier, ask(id), now).usage, id, true, now).usage;

describe("how many auto apply may send", () => {
  it("gives free accounts three a day, and three more the next day", () => {
    let u = start;
    for (const id of ["1", "2", "3"]) u = send(u, id);
    expect(takePass(u, "free", ask("4"), NOW).no).toBe("limit");
    expect(left(u, "free", NOW + DAY).day).toBe(3);
    expect(takePass(u, "free", ask("4"), NOW + DAY).no).toBeUndefined();
    expect(new Date(nextDay(NOW)).toISOString()).toBe("2027-01-16T00:00:00.000Z");
  });

  it("only counts confirmed ones, and each pass once", () => {
    const taken = takePass(start, "free", ask("1"), NOW).usage;
    expect(left(spendPass(taken, "1", false, NOW).usage, "free", NOW).day).toBe(3);
    const sent = spendPass(taken, "1", true, NOW).usage;
    expect(spendPass(sent, "1", true, NOW)).toMatchObject({ pass: null, usage: { dayUsed: 1 } });
    expect(spendPass(sent, "made-up", true, NOW).usage.dayUsed).toBe(1);
  });

  it("holds places for ones on their way, for a while", () => {
    let u = start;
    for (const id of ["1", "2", "3"]) u = takePass(u, "free", ask(id), NOW).usage;
    expect(takePass(u, "free", ask("4"), NOW).no).toBe("pending");
    expect(takePass(u, "free", ask("4"), NOW + 4 * 60_000).no).toBeUndefined();
  });

  it("stops someone who keeps saying it failed", () => {
    let u = start;
    for (let i = 0; i < 30; i++) u = spendPass(takePass(u, "free", ask(`${i}`), NOW).usage, `${i}`, false, NOW).usage;
    expect(takePass(u, "free", ask("x"), NOW).no).toBe("limit");
  });

  it("gives Premium 50 a day and 1,000 a month", () => {
    expect(left({ ...start, day: "2027-01-15", month: "2027-01", dayUsed: 50, monthUsed: 300 }, "premium", NOW)).toEqual({ day: 0, month: 700 });
    expect(left({ ...start, day: "2027-01-14", month: "2027-01", dayUsed: 50, monthUsed: 990 }, "premium", NOW)).toEqual({ day: 10, month: 10 });
    expect(left({ ...start, day: "2027-01-14", month: "2027-01", monthUsed: 1000 }, "premium", NOW + 20 * DAY).day).toBe(50);
  });

  it("runs in one browser at a time", () => {
    expect(takePass(start, "premium", ask("1", "other"), NOW).no).toBe("elsewhere");
  });

  it("leaves out a job site that started failing", () => {
    const ashby = (sent: number, failed: number) => reliableSites([{ _id: "jobs.ashbyhq.com", sent, failed }]).includes("jobs.ashbyhq.com");
    expect([ashby(0, 20), ashby(90, 10), ashby(20, 80)]).toEqual([true, true, false]);
  });
});
