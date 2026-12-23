import { describe, expect, it } from "vitest";
import { pixelText } from "./pixel-font";

describe("pixelText", () => {
  it("draws every digit and label as a clean block of dots", () => {
    for (const text of ["0123456789", "SCORE", "NEW BEST"]) {
      const rows = pixelText(text);
      expect(rows).toHaveLength(7);
      expect(new Set(rows.map((row) => row.length)).size, text).toBe(1);
      expect(rows.join("")).toMatch(/^[#.]+$/);
    }
  });

  it("gives each digit its own shape and the same width", () => {
    const digits = [..."0123456789"].map((digit) => pixelText(digit));
    expect(new Set(digits.map((rows) => rows.join())).size).toBe(10);
    expect(new Set(digits.map((rows) => rows[0]?.length)).size).toBe(1);
  });

  it("leaves a gap between letters, so numbers do not move as they grow", () => {
    expect(pixelText("00073")[0]).toHaveLength(5 * 8 - 1);
  });

  it("rejects a letter it cannot draw", () => {
    expect(() => pixelText("?")).toThrow("?");
  });
});
