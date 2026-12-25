import { describe, expect, it } from "vitest";
import { readableText } from "./color";
import { blend, DAY, skyAt } from "./sky";

const channels = (color: string) =>
  [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
const day = Array.from({ length: DAY }, (_, points) => skyAt(points));

describe("the sky", () => {
  it("goes from day to night and back", () => {
    expect(skyAt(0)).toMatchObject({ sun: 1, moon: 0 });
    expect(readableText(skyAt(0).color)).toBe("#000000");
    expect(skyAt(300)).toMatchObject({ sun: 0, moon: 1 });
    expect(readableText(skyAt(300).color)).toBe("#ffffff");
    expect(skyAt(DAY)).toEqual(skyAt(0));
    expect(skyAt(DAY * 3 + 300)).toEqual(skyAt(300));
  });

  it("is warm at sunset and at dawn", () => {
    for (const points of [175, 440]) {
      const [red = 0, , blue = 0] = channels(skyAt(points).color);
      expect(red).toBeGreaterThan(blue + 30);
    }
  });

  it("changes gradually, also from one day to the next", () => {
    for (let points = 0; points < DAY; points++) {
      const next = channels(skyAt(points + 1).color);
      channels(skyAt(points).color).forEach((value, i) => {
        expect(
          Math.abs(value - (next[i] ?? 0)),
          `at ${points}`,
        ).toBeLessThanOrEqual(12);
      });
    }
  });

  it("turns the text once at sunset and once at dawn, without flicker", () => {
    const texts = day.map(({ color }) => readableText(color));
    const turns = texts.filter((text, i) => text !== texts.at(i - 1));
    expect(turns).toHaveLength(2);
  });

  it("never shows the sun and the moon together", () => {
    for (const { sun, moon } of day) expect(Math.min(sun, moon)).toBe(0);
  });
});

describe("blending", () => {
  it("goes from one color to the other", () => {
    expect(blend("#000000", "#ffffff", 0)).toBe("#000000");
    expect(blend("#000000", "#ff8001", 1)).toBe("#ff8001");
    expect(blend("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(blend("#000000", "#050505", 1)).toBe("#050505");
  });
});
