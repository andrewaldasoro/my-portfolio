import type { Theme } from "./theme";

/**
 * Restores the saved theme before the first paint, and returns it. Without a
 * valid one it uses `theme`. A page with its own color keeps it.
 *
 * Its source is inlined in <head>, so it must not reference anything outside
 * its own body. It repeats the math of `readableText`; the tests compare both.
 */
export function applySavedTheme(
  theme: Theme = { mode: "system", light: "#f5ce4d", dark: "#1d2b53" },
): Theme {
  const isDark = (color: string) => {
    const channel = (start: number) => {
      const c = Number.parseInt(color.slice(start, start + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance =
      0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
    return (luminance + 0.05) ** 2 < 0.0525;
  };
  try {
    const valid = /^#[0-9a-f]{6}$/;
    const saved = localStorage.getItem("theme");
    // Saved before there were modes.
    const old = localStorage.getItem("background-color") ?? "";
    if (saved) {
      const { mode, light, dark } = JSON.parse(saved);
      if (
        /^(light|dark|system)$/.test(mode) &&
        valid.test(light) &&
        valid.test(dark)
      )
        theme = { mode, light, dark };
    } else if (valid.test(old)) {
      const mode = isDark(old) ? "dark" : "light";
      theme = { ...theme, mode, [mode]: old };
    }
  } catch {
    // Storage is blocked or damaged: keep the theme in use.
  }
  const { dataset, style } = document.documentElement;
  if (!("fixedTheme" in dataset)) {
    const system = matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    const color = theme[theme.mode === "system" ? system : theme.mode];
    style.setProperty("--background-color", color);
    style.setProperty("--color", isDark(color) ? "#ffffff" : "#000000");
    style.setProperty("color-scheme", isDark(color) ? "dark" : "light");
  }
  return theme;
}
