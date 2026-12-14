import { describe, expect, it } from "vitest";
import { inUsOrCanada } from "@/lib/job-feeds";
import { prettyLocation } from "@/lib/place-names";
import { tidyPlace } from "../extract/normalize";

describe("prettyLocation", () => {
  it.each([
    ["US-San Francisco", "San Francisco, CA"],
    ["US-Remote, Chicago, Atlanta", "Remote, US; Chicago, IL; Atlanta, GA"],
    ["US-REM, CHI, ATL", "Remote, US; Chicago, IL; Atlanta, GA"],
    ["US - San Francisco, Seattle, New York City", "San Francisco, CA; Seattle, WA; New York, NY"],
    ["US - Remote", "Remote, US"],
    ["US-NY", "New York, NY"],
    ["US- Chicago", "Chicago, IL"],
    ["CA-Toronto", "Toronto, ON"],
    ["CA-Remote", "Remote, Canada"],
    ["US-SF, US-NYC, US-Seattle, US-Remote", "San Francisco, CA; New York, NY; Seattle, WA; Remote, US"],
    ["SF-HQ, Chicago, New York, US-Remote", "San Francisco, CA; Chicago, IL; New York, NY; Remote, US"],
    ["US-Remote or San Francisco", "Remote, US; San Francisco, CA"],
    ["US-SF, US-Seattle, US-West-Remote", "San Francisco, CA; Seattle, WA; Remote, US"],
    ["US-Illinois", "Illinois"],
    ["US-CA-Menlo Park", "Menlo Park, CA"],
    ["US-WA-Bellevue, US-NY-Brooklyn", "Bellevue, WA; Brooklyn, NY"],
  ])("%s → %s", (raw, nice) => {
    expect(prettyLocation(raw)).toBe(nice);
    expect(tidyPlace(raw)).toBe(nice);
  });

  it("leaves ordinary places alone", () => {
    for (const p of ["Austin, TX", "San Diego, CA - Remote", "Remote", "London, UK", "NYC-Privy", "Toronto, ON or Vancouver, BC", ""]) expect(prettyLocation(p)).toBe(p);
  });

  it("keeps the tidied places in the US or Canada", () => {
    for (const p of ["Remote, US", "Remote, Canada", "Chicago, IL", "Toronto, ON"]) expect(inUsOrCanada(p)).toBe(true);
  });
});
