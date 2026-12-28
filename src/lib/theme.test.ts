import { describe, expect, it } from "vitest";
import { palette } from "../data/palette";
import { toneOf } from "./color";
import { activeTone, type Theme, withColor } from "./theme";

const theme: Theme = { mode: "system", light: "#f5ce4d", dark: "#1d2b53" };

describe("activeTone", () => {
  it("follows the computer only in system", () => {
    expect(activeTone(theme, "dark")).toBe("dark");
    expect(activeTone(theme, "light")).toBe("light");
    expect(activeTone({ ...theme, mode: "light" }, "dark")).toBe("light");
    expect(activeTone({ ...theme, mode: "dark" }, "light")).toBe("dark");
  });
});

describe("withColor", () => {
  it("keeps the mode for a color that fits it", () => {
    expect(withColor(theme, "#c9b8ff", "light")).toEqual({
      ...theme,
      light: "#c9b8ff",
    });
  });

  it("switches the mode for a color of the other tone", () => {
    expect(withColor(theme, "#1f4d3a", "light")).toEqual({
      mode: "dark",
      light: "#f5ce4d",
      dark: "#1f4d3a",
    });
  });
});

describe("the palette", () => {
  it("has eight light and eight dark colors, with a name each", () => {
    const tones = palette.map(({ color }) => toneOf(color));
    expect(tones).toEqual([
      ...Array(8).fill("light"),
      ...Array(8).fill("dark"),
    ]);
    expect(new Set(palette.map(({ name }) => name)).size).toBe(16);
  });
});
