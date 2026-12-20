import { describe, expect, it } from "vitest";
import { jobCountries } from "./job-location";
import { clearedBetween, jobsStarts, startQuery } from "./jobs-start";

const none = { date: false, location: false };
const q = (s: string) => new URLSearchParams(s);

describe("jobsStarts", () => {
  it("starts on the last 24 hours in the visitor's country, then 7 days, then any time", () => {
    const US = { location: "United States" };
    expect(jobsStarts({}, "US", none)).toEqual([{ dateDays: 1, ...US }, { dateDays: 7, ...US }, US]);
    expect(jobsStarts({ utm_source: "newsletter" }, "ca", none)[0]).toEqual({ dateDays: 1, location: "Canada" });
  });
  it("picks no country for visitors from elsewhere", () => {
    for (const c of ["IN", null]) expect(jobsStarts({}, c, none)).toEqual([{ dateDays: 1 }, { dateDays: 7 }, {}]);
  });
  it("leaves the list alone once something is chosen", () => {
    for (const params of [{ q: "nurse" }, { roles: "Data" }, { date: "7" }, { page: "2" }, { all: "1" }]) expect(jobsStarts(params, "US", none)).toEqual([]);
  });
  it("doesn't bring back what was cleared", () => {
    expect(jobsStarts({}, "US", { date: true, location: false })).toEqual([{ location: "United States" }]);
    expect(jobsStarts({}, "US", { date: false, location: true })[0]).toEqual({ dateDays: 1 });
    expect(jobsStarts({}, "US", { date: true, location: true })).toEqual([{}]);
  });
});

describe("jobCountries for cities with no state", () => {
  it("knows the common ones", () => {
    for (const l of ["San Francisco", "San Francisco-HQ (Remote)", "NYC Office", "Chicago (Headquarters); Seattle", "SF Office (Remote)", "Remote in the U.S."]) expect(jobCountries(l)).toEqual(["United States"]);
    expect(jobCountries("Vancouver")).toEqual(["Canada"]);
  });
  it("leaves other places and plain Remote alone", () => {
    for (const l of ["Remote", "San Jose, Costa Rica", "London or Boston", "Brazil - Rio de Janeiro"]) expect(jobCountries(l)).toEqual([]);
    expect(jobCountries("Vancouver, WA")).toEqual(["United States"]);
    expect(jobCountries("Boston, MA or Toronto, ON")).toEqual(["United States", "Canada"]);
  });
});

describe("clearedBetween", () => {
  const start = q(startQuery({ dateDays: 1, location: "Canada" }));
  it("notices each one taken away", () => {
    expect(clearedBetween(start, q("date=1"))).toEqual(["location"]);
    expect(clearedBetween(start, q("location=Canada"))).toEqual(["date"]);
    expect(clearedBetween(start, q("all=1"))).toEqual(["date", "location"]);
    expect(clearedBetween(q("location=Canada|United States"), q("location=United States"))).toEqual(["location"]);
  });
  it("doesn't count a change or an addition", () => {
    expect(clearedBetween(start, q("date=7&location=Canada|United States&roles=Data"))).toEqual([]);
  });
});
