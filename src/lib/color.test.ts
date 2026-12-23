import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor, randomColor, readableText } from "./color";

describe("parseColor", () => {
  it.each([
    ["#ABCDEF", "#abcdef"],
    ["#abc", "#aabbcc"],
  ])("normalizes %s to %s", (input, expected) => {
    expect(parseColor(input)).toBe(expected);
  });

  it.each([null, undefined, "", "garbage", "#12", "#12345g", "red;}"])(
    "rejects %s",
    (input) => {
      expect(parseColor(input)).toBeNull();
    },
  );
});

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
  it("covers the whole range and always pads", () => {
    expect(randomColor(() => 0)).toBe("#000000");
    expect(randomColor(() => 0.9999999999)).toBe("#ffffff");
  });
});
