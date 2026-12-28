import { afterEach, describe, expect, it, vi } from "vitest";
import { palette } from "../data/palette";
import { readableText, toneOf } from "./color";
import type { Theme } from "./theme";
import { applySavedTheme } from "./theme-init";

const defaults: Theme = { mode: "system", light: "#f5ce4d", dark: "#1d2b53" };

/** Runs the function the way the page does: from its source, with no imports. */
function run(
  saved: Record<string, string> | "blocked",
  {
    dark = false,
    fixed = false,
    fallback = undefined as Theme | undefined,
  } = {},
) {
  const style = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem(key: string) {
      if (saved === "blocked") throw new Error("SecurityError");
      return saved[key] ?? null;
    },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: dark }));
  vi.stubGlobal("document", {
    documentElement: {
      dataset: fixed ? { fixedTheme: "true" } : {},
      style: { setProperty: (k: string, v: string) => style.set(k, v) },
    },
  });
  const theme: Theme = new Function(
    "theme",
    `return (${applySavedTheme.toString()})(theme)`,
  )(fallback);
  return { theme, style, color: style.get("--background-color") };
}

const save = (theme: unknown) => ({ theme: JSON.stringify(theme) });

afterEach(() => vi.unstubAllGlobals());

describe("applySavedTheme", () => {
  it("follows the computer when nothing is saved", () => {
    expect(run({}).theme).toEqual(defaults);
    expect(run({}).color).toBe("#f5ce4d");
    expect(run({}, { dark: true }).color).toBe("#1d2b53");
    expect(run({}, { dark: true }).style.get("color-scheme")).toBe("dark");
  });

  it("starts with the first color of each tone in the palette", () => {
    for (const tone of ["light", "dark"] as const)
      expect(palette.find(({ color }) => toneOf(color) === tone)?.color).toBe(
        defaults[tone],
      );
  });

  it("prefers a chosen mode over the computer", () => {
    const light = { mode: "light", light: "#c9b8ff", dark: "#1f4d3a" };
    expect(run(save(light), { dark: true }).color).toBe("#c9b8ff");
    expect(run(save({ ...light, mode: "dark" })).color).toBe("#1f4d3a");
    expect(run(save(light)).theme).toEqual(light);
  });

  it("keeps a color saved before there were modes, in its own mode", () => {
    const old = (color: string) => run({ "background-color": color }).theme;
    expect(old("#1f4d3a")).toEqual({
      ...defaults,
      mode: "dark",
      dark: "#1f4d3a",
    });
    expect(old("#c9b8ff")).toEqual({
      ...defaults,
      mode: "light",
      light: "#c9b8ff",
    });
  });

  it.each(["#808080", "#7f7f7f", "#757575", "#0000ff", "#ff6347", "#f5ce4d"])(
    "applies %s with the same text color as readableText",
    (color) => {
      const { style } = run({ "background-color": color });
      expect(style.get("--background-color")).toBe(color);
      expect(style.get("--color")).toBe(readableText(color));
      expect(style.get("color-scheme")).toBe(toneOf(color));
    },
  );

  it.each([
    ["garbage", { theme: "garbage" }],
    ["null", { theme: "null" }],
    ["an empty object", { theme: "{}" }],
    ["an unknown mode", save({ ...defaults, mode: "pink" })],
    ["half a color", save({ ...defaults, dark: "#abc" })],
    ["a damaged old color", { "background-color": "#abc" }],
    ["blocked storage", "blocked" as const],
  ])("falls back to the theme in use with %s", (_, saved) => {
    const fallback: Theme = {
      mode: "dark",
      light: "#c9b8ff",
      dark: "#1f4d3a",
    };
    expect(run(saved).theme).toEqual(defaults);
    expect(run(saved, { fallback }).theme).toEqual(fallback);
    expect(run(saved, { fallback }).color).toBe("#1f4d3a");
  });

  it("leaves a page with its own color alone", () => {
    const { theme, style } = run({}, { fixed: true });
    expect(style.size).toBe(0);
    expect(theme).toEqual(defaults);
  });
});
