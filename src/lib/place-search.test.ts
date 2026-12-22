import { describe, expect, it } from "vitest";
import { searchPlaces, type PlaceName } from "./place-search";

const PLACES: PlaceName[] = [
  ["United States"], ["California", "CA"], ["New York State", "NY"], ["New York, NY"], ["San Francisco, CA"], ["Texas", "TX"], ["United Kingdom"],
  ["London, United Kingdom"], ["Austin, TX"], ["Los Angeles, CA"], ["São Paulo, Brazil"], ["York, PA"], ["Las Vegas, NV"],
];

describe("searchPlaces", () => {
  it("puts names that start with it before names that only have it later", () => {
    expect(searchPlaces(PLACES, "york")).toEqual(["York, PA", "New York State", "New York, NY"]);
  });
  it("knows short forms", () => {
    expect(searchPlaces(PLACES, "uk")[0]).toBe("United Kingdom");
    expect(searchPlaces(PLACES, "nyc")).toEqual(["New York, NY"]);
    expect(searchPlaces(PLACES, "tx")).toEqual(["Texas", "Austin, TX"]);
    expect(searchPlaces(PLACES, "LA").slice(0, 2)).toEqual(["Los Angeles, CA", "Las Vegas, NV"]);
  });
  it("doesn't mind accents, commas or capitals", () => {
    expect(searchPlaces(PLACES, "sao paulo")).toEqual(["São Paulo, Brazil"]);
    expect(searchPlaces(PLACES, "austin tx")).toEqual(["Austin, TX"]);
  });
  it("finds nothing for nothing, and stops at the limit", () => {
    expect(searchPlaces(PLACES, "  ")).toEqual([]);
    expect(searchPlaces(PLACES, "atlantis")).toEqual([]);
    expect(searchPlaces(PLACES, "u", 1)).toEqual(["United States"]);
  });
});
