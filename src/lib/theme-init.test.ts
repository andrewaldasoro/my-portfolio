import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { palette } from "../data/palette";
import {
  contrastRatio,
  iconOf,
  readableText,
  savedTheme,
  type Theme,
  themeScript,
  toneOf,
  withColor,
} from "./theme-init";

const defaults: Theme = { mode: "system", light: "#f5ce4d", dark: "#1d2b53" };

/** Runs the script of <head> the way the page does, with no imports. */
function run(
  saved: Record<string, string> | "blocked",
  { dark = false, fallback = undefined as Theme | undefined } = {},
) {
  const style = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem(key: string) {
      if (saved === "blocked") throw new Error("SecurityError");
      return saved[key] ?? null;
    },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: dark }));
  let icon = "";
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {
    querySelector: (selector: string) =>
      selector === "link[rel=icon]" && {
        setAttribute(_: string, href: string) {
          icon = href;
        },
      },
    documentElement: {
      dataset: {},
      style: { setProperty: (k: string, v: string) => style.set(k, v) },
    },
  });
  new Function(themeScript)();
  return {
    theme: savedTheme(fallback),
    style,
    icon,
    color: style.get("--background-color"),
  };
}

const save = (theme: unknown) => ({ theme: JSON.stringify(theme) });

afterEach(() => vi.unstubAllGlobals());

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

describe("the saved theme", () => {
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
    "applies %s with its text color and its icon",
    (color) => {
      const { style, icon } = run({ "background-color": color });
      expect(style.get("--background-color")).toBe(color);
      expect(style.get("--color")).toBe(readableText(color));
      expect(style.get("color-scheme")).toBe(toneOf(color));
      expect(icon).toBe(iconOf(color));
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
    expect(run(saved).color).toBe("#f5ce4d");
  });
});

describe("withColor", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });

  it("keeps the mode for a color that fits it", () => {
    expect(withColor(defaults, "#c9b8ff")).toEqual({
      ...defaults,
      light: "#c9b8ff",
    });
  });

  it("switches the mode for a color of the other tone", () => {
    expect(withColor(defaults, "#1f4d3a")).toEqual({
      mode: "dark",
      light: "#f5ce4d",
      dark: "#1f4d3a",
    });
  });
});

describe("iconOf", () => {
  const drawing = (color: string) => {
    const [type, svg = ""] = iconOf(color).split(",");
    expect(type).toBe("data:image/svg+xml");
    return decodeURIComponent(svg);
  };

  it("is filled with the color", () => {
    expect(drawing("#f5ce4d")).toContain('fill="#f5ce4d"');
    expect(drawing("#1d2b53")).toContain('fill="#1d2b53"');
  });

  it("only has a white outline when the color is dark", () => {
    expect(drawing("#f5ce4d")).not.toContain("#ffffff");
    expect(drawing("#1d2b53")).toContain('stroke="#ffffff"');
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
