import { describe, expect, it } from "vitest";
import { lookOf } from "./logo-look";

type Pixel = [number, number, number, number];
const CLEAR: Pixel = [0, 0, 0, 0];

// A 32 by 32 logo: `mark` in the middle, `around` everywhere else.
function logo(mark: Pixel, around: Pixel) {
  const data = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) data.set(x > 7 && x < 24 && y > 7 && y < 24 ? mark : around, (y * 32 + x) * 4);
  }
  return data;
}

describe("lookOf", () => {
  it("flips a logo printed on white", () => {
    expect(lookOf(logo([0, 0, 0, 255], [255, 255, 255, 255])).draw).toBe("flip");
    expect(lookOf(logo([255, 80, 10, 255], [255, 255, 255, 255]))).toEqual({ draw: "flip", color: "255 80 10" });
  });
  it("flips dark ink with nothing behind it", () => {
    expect(lookOf(logo([20, 20, 20, 255], CLEAR)).draw).toBe("flip");
  });
  it("knows white ink with nothing behind it, which would vanish on white", () => {
    expect(lookOf(logo([255, 255, 255, 255], CLEAR)).draw).toBe("pale");
  });
  it("leaves bright ink and icons with their own background alone", () => {
    expect(lookOf(logo([0, 105, 255, 255], CLEAR))).toEqual({ draw: "asis", color: "0 105 255" });
    expect(lookOf(logo([255, 255, 255, 255], [0, 0, 0, 255])).draw).toBe("asis");
    expect(lookOf(logo([255, 255, 255, 255], [51, 95, 255, 255]))).toEqual({ draw: "asis", color: "51 95 255" });
  });
  it("finds no color in a black and white logo", () => {
    expect(lookOf(logo([0, 0, 0, 255], [255, 255, 255, 255])).color).toBe("");
  });
});
