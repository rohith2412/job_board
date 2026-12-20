import { describe, expect, it } from "vitest";
import { parsePay } from "./pay";
import { formatSalary } from "./utils";

describe("parsePay", () => {
  it.each([
    ["$110K – $150K • Offers Equity", 110_000, 150_000, "YEAR", null],
    ["$121.5K – $167.1K • Offers Equity • Offers Bonus", 121_500, 167_100, "YEAR", null],
    ["$148,000–$195,000 per year", 148_000, 195_000, "YEAR", null],
    ["$20.35–$33.48 per hour", 20.35, 33.48, "HOUR", null],
    ["$35 – $45 per hour • $20K – $35K Equity • Multiple Ranges", 35, 45, "HOUR", null],
    ["$100K – $180K • 0.05% – 0.2%", 100_000, 180_000, "YEAR", null],
    ["$110 – $150K", 110_000, 150_000, "YEAR", null],
    ["$250K – $1.5M • Offers Equity", 250_000, 1_500_000, "YEAR", null],
    ["$18.75-$22.25/hr", 18.75, 22.25, "HOUR", null],
    ["$47–$47 USD per hour-wage", 47, 47, "HOUR", "USD"],
    ["$1.2K – $1.4K per week • Multiple Ranges", 1_200, 1_400, "WEEK", null],
    ["$15.4K per month", 15_400, 15_400, "MONTH", null],
    ["$34.62 – $39.81 • Offers Equity", 34.62, 39.81, "HOUR", null],
    ["$125K", 125_000, 125_000, "YEAR", null],
    ["$150,000 - $180,000/yr", 150_000, 180_000, "YEAR", null],
    ["CA$161K – CA$272K • Offers Equity", 161_000, 272_000, "YEAR", "CAD"],
    ["$117,500 - $164,500 CAD", 117_500, 164_500, "YEAR", "CAD"],
    ["£116K – £133K", 116_000, 133_000, "YEAR", "GBP"],
  ])("%s", (text, min, max, unit, currency) => {
    expect(parsePay(text)).toEqual({ min, max, unit, currency });
  });

  it.each(["", "Competitive", "$600–$795", "$110 per year", "0.05% – 0.2%", "$200K – $100K"])("says nothing for %j", (text) => {
    expect(parsePay(text)).toBeNull();
  });
});

describe("formatSalary", () => {
  it("adds commas and leaves cents alone", () => {
    expect(formatSalary("$110000 – $150000")).toBe("$110,000 – $150,000");
    expect(formatSalary("$20.05–$33.48 per hour")).toBe("$20.05–$33.48 per hour");
    expect(formatSalary("$100K – $180K • 0.05% – 0.2%")).toBe("$100K – $180K • 0.05% – 0.2%");
  });
});
