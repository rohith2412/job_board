import { describe, expect, it } from "vitest";
import { jobCountries } from "./job-location";
import { clearedBetween, jobsStarts, lastingChoices, shouldAsk, startQuery } from "./jobs-start";

const none = { date: false, location: false };
const q = (s: string) => new URLSearchParams(s);

describe("jobsStarts", () => {
  it("starts on the last 24 hours in the visitor's country, then 7 days, then any time, then every country", () => {
    const US = { location: "United States" };
    expect(jobsStarts({}, "US", none)).toEqual([{ dateDays: 1, ...US }, { dateDays: 7, ...US }, US, { dateDays: 1 }, { dateDays: 7 }, {}]);
    expect(jobsStarts({ utm_source: "newsletter" }, "ca", none)[0]).toEqual({ dateDays: 1, location: "Canada" });
  });
  it("picks the visitor's country anywhere, and none when it isn't known", () => {
    expect(jobsStarts({}, "IN", none)[0]).toEqual({ dateDays: 1, location: "India" });
    expect(jobsStarts({}, "gb", none)[0]).toEqual({ dateDays: 1, location: "United Kingdom" });
    for (const c of ["XX", null]) expect(jobsStarts({}, c, none)).toEqual([{ dateDays: 1 }, { dateDays: 7 }, {}]);
  });
  it("leaves the list alone once something is chosen", () => {
    for (const params of [{ q: "nurse" }, { roles: "Data" }, { date: "7" }, { page: "2" }, { all: "1" }]) expect(jobsStarts(params, "US", none)).toEqual([]);
  });
  it("doesn't bring back what was cleared", () => {
    expect(jobsStarts({}, "US", { date: true, location: false })).toEqual([{ location: "United States" }, {}]);
    expect(jobsStarts({}, "US", { date: false, location: true })[0]).toEqual({ dateDays: 1 });
    expect(jobsStarts({}, "US", { date: true, location: true })).toEqual([{}]);
  });
});

describe("jobCountries for cities with no state", () => {
  it("knows the common ones", () => {
    for (const l of ["San Francisco", "San Francisco-HQ (Remote)", "NYC Office", "Chicago (Headquarters); Seattle", "SF Office (Remote)", "Remote in the U.S."]) expect(jobCountries(l)).toEqual(["United States"]);
    expect(jobCountries("Vancouver")).toEqual(["Canada"]);
  });
  it("names countries elsewhere too, and leaves plain Remote alone", () => {
    expect(jobCountries("Remote")).toEqual([]);
    expect(jobCountries("San Jose, Costa Rica")).toEqual(["Costa Rica"]);
    expect(jobCountries("London or Boston")).toEqual(["United States", "United Kingdom"]);
    expect(jobCountries("Brazil - Rio de Janeiro")).toEqual(["Brazil"]);
    expect(jobCountries("Bengaluru, Karnataka, India")).toEqual(["India"]);
    expect(jobCountries("London, ON")).toEqual(["Canada"]);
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

describe("the choices someone signed in last made", () => {
  it("keeps the lasting ones, not a search, a company or a page", () => {
    expect(lastingChoices(q("roles=Nursing&level=Entry level&q=icu&company=Kaiser&page=3&date=7&remote=true"))).toBe("roles=Nursing&level=Entry+level&remote=true");
  });
  it("come back with the usual start: their roles, newest first, in their country unless they picked a place", () => {
    const saved = "roles=Nursing";
    const starts = jobsStarts({}, "US", none, saved);
    expect(starts[0]).toEqual({ dateDays: 1, saved, location: "United States" });
    expect(starts.at(-1)).toEqual({ saved });
    expect(q(startQuery(starts[0])).toString()).toBe("roles=Nursing&date=1&location=United+States");
    expect(jobsStarts({}, "US", none, "roles=Nursing&location=India")).toEqual([{ dateDays: 1, saved: "roles=Nursing&location=India" }, { dateDays: 7, saved: "roles=Nursing&location=India" }, { saved: "roles=Nursing&location=India" }]);
  });
  it("give way to anything in the address", () => {
    expect(jobsStarts({ roles: "Data" }, "US", none, "roles=Nursing")).toEqual([]);
  });
});

describe("asking a first-time visitor what they're after", () => {
  it("asks once, on a plain /jobs, when nothing is remembered", () => {
    expect(shouldAsk({}, false, "")).toBe(true);
    expect(shouldAsk({ utm_source: "newsletter" }, false, "")).toBe(true);
    expect(shouldAsk({}, true, "")).toBe(false);
    expect(shouldAsk({}, false, "roles=Data")).toBe(false);
    expect(shouldAsk({ roles: "Data" }, false, "")).toBe(false);
  });
});
