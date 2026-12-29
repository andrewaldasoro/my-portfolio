// What a page needs to find its colors before the first paint. The sources of
// these functions are inlined in <head>, so they can only use each other. The
// scripts of the page take them from `window.theme`: importing them would send
// everything twice.

/** Light colors are easier to read with black text, dark ones with white. */
export type Tone = "light" | "dark";

export type Mode = Tone | "system";

/** What the visitor chose: a mode, and a background for each tone. */
export interface Theme {
  mode: Mode;
  light: string;
  dark: string;
}

/** WCAG 2 relative luminance. */
export function luminance(color: string): number {
  const channel = (start: number) => {
    const c = Number.parseInt(color.slice(start, start + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG 2 contrast ratio, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The limit is where black and white text are equally easy to read. */
export function toneOf(background: string): Tone {
  return (luminance(background) + 0.05) ** 2 < 0.0525 ? "dark" : "light";
}

/** Black or white, whichever is easier to read on the background. */
export function readableText(background: string): "#000000" | "#ffffff" {
  return toneOf(background) === "dark" ? "#ffffff" : "#000000";
}

/** The icon of the tab. The outline keeps dark ones visible on dark tabs. */
export function iconOf(color: string): string {
  const outline = toneOf(color) === "dark" ? "#ffffff" : color;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="26" fill="${color}" stroke="${outline}" stroke-width="8"/></svg>`,
  )}`;
}

/** The tone in use, which is the one of the visitor's computer in system. */
export function activeTone({ mode }: Theme): Tone {
  if (mode !== "system") return mode;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** The saved theme, or `theme` when there is no valid one. */
export function savedTheme(
  theme: Theme = { mode: "system", light: "#f5ce4d", dark: "#1d2b53" },
): Theme {
  const valid = /^#[0-9a-f]{6}$/;
  try {
    const saved = localStorage.getItem("theme");
    if (saved) {
      const { mode, light, dark } = JSON.parse(saved);
      return /^(light|dark|system)$/.test(mode) &&
        valid.test(light) &&
        valid.test(dark)
        ? { mode, light, dark }
        : theme;
    }
    // Saved before there were modes.
    const old = localStorage.getItem("background-color") ?? "";
    if (valid.test(old))
      return { ...theme, mode: toneOf(old), [toneOf(old)]: old };
  } catch {
    // Storage is blocked or damaged.
  }
  return theme;
}

export function paint(color: string): void {
  const { style } = document.documentElement;
  style.setProperty("--background-color", color);
  style.setProperty("--color", readableText(color));
  style.setProperty("color-scheme", toneOf(color));
}

export function showIcon(color: string): void {
  document.querySelector("link[rel=icon]")?.setAttribute("href", iconOf(color));
}

/** The new theme for a color, whose tone decides the mode if it must. */
export function withColor(theme: Theme, color: string): Theme {
  const tone = toneOf(color);
  const mode = tone === activeTone(theme) ? theme.mode : tone;
  return { ...theme, mode, [tone]: color };
}

const shared = { activeTone, paint, savedTheme, showIcon, toneOf, withColor };

declare global {
  interface Window {
    theme: typeof shared;
  }
}

/** Restores the saved theme, except on a page with its own color. */
function restore(): void {
  if ("fixedTheme" in document.documentElement.dataset) return;
  const theme = savedTheme();
  const color = theme[activeTone(theme)];
  paint(color);
  showIcon(color);
}

// Every page carries it, so it goes without its indentation.
export const themeScript = `(() => {
${[luminance, readableText, iconOf, ...Object.values(shared), restore].join("\n")}
window.theme = { ${Object.keys(shared)} };
restore();
})()`.replace(/\n\s+/g, "\n");
