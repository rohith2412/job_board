import { describe, expect, it } from "vitest";
import { biggest, companyRows, letterOf, lettersWith } from "./company-list";

const c = (company: string, count = 1) => ({ company, count, locations: ["a", "b", "c", "d"] });

describe("the companies list", () => {
  it("has one row per company page, and none for a name without an address", () => {
    const rows = companyRows([c("Zed", 9), c("-ASG-", 1), c("ASG", 4), c("字节跳动"), c("1Password", 5)]);
    expect(rows.map((r) => r.slug)).toEqual(["1password", "asg", "zed"]);
    expect(rows[1]).toEqual({ name: "-ASG-", slug: "asg", count: 1, locations: ["a", "b", "c"] });
    expect(companyRows([{ company: "X", count: 2, locations: ["Hingham, MA; 42.1851; -70.8929", "Hingham, MA"] }])[0].locations).toEqual(["Hingham, MA"]);
    expect(biggest(rows, 2).map((r) => r.slug)).toEqual(["zed", "1password"]);
    expect(lettersWith(rows)).toEqual(["a", "z", "0-9"]);
    expect(letterOf("3m")).toBe("0-9");
  });
});
