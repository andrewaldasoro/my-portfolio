import { describe, expect, it } from "vitest";
import { blend, DAY, skyAt } from "./sky";
import { readableText } from "./theme-init";

const channels = (color: string) =>
  [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
/** The sky ten times per second. */
const day = Array.from({ length: DAY * 10 }, (_, i) => skyAt(i / 10));

describe("the sky", () => {
  it("goes from day to night and back", () => {
    expect(skyAt(0)).toMatchObject({ sun: 1, moon: 0 });
    expect(readableText(skyAt(0).color)).toBe("#000000");
    expect(skyAt(70)).toMatchObject({ sun: 0, moon: 1 });
    expect(readableText(skyAt(70).color)).toBe("#ffffff");
    expect(skyAt(DAY)).toEqual(skyAt(0));
    expect(skyAt(DAY * 3 + 70)).toEqual(skyAt(70));
  });

  it("takes two minutes, and starts with a good while of daylight", () => {
    expect(DAY).toBe(120);
    expect(skyAt(25)).toEqual(skyAt(0));
  });

  it("is warm at sunset and at dawn", () => {
    for (const seconds of [44, 106]) {
      const [red = 0, , blue = 0] = channels(skyAt(seconds).color);
      expect(red).toBeGreaterThan(blue + 30);
    }
  });

  it("changes gradually, also from one day to the next", () => {
    day.forEach(({ color }, i) => {
      const next = channels(day[(i + 1) % day.length]?.color ?? "");
      channels(color).forEach((value, channel) => {
        expect(
          Math.abs(value - (next[channel] ?? 0)),
          `at ${i / 10} seconds`,
        ).toBeLessThanOrEqual(3);
      });
    });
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
