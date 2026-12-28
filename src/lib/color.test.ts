import { describe, expect, it } from "vitest";
import { contrastRatio, randomColor, readableText, toneOf } from "./color";

describe("contrastRatio", () => {
  it("is 21 between black and white, in either order", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21);
  });
});

describe("readableText", () => {
  it("reaches 4.5:1 on every kind of background", () => {
    const levels = ["00", "33", "66", "75", "77", "80", "99", "cc", "ff"];
    for (const r of levels)
      for (const g of levels)
        for (const b of levels) {
          const background = `#${r}${g}${b}`;
          expect(
            contrastRatio(background, readableText(background)),
            background,
          ).toBeGreaterThanOrEqual(4.5);
        }
  });
});

describe("randomColor", () => {
  it.each(["light", "dark"] as const)("only gives %s colors", (tone) => {
    for (let i = 0; i < 200; i++) expect(toneOf(randomColor(tone))).toBe(tone);
  });

  it("covers the whole range and always pads", () => {
    expect(randomColor("dark", () => 0)).toBe("#000000");
    expect(randomColor("light", () => 0.9999999999)).toBe("#ffffff");
  });
});
