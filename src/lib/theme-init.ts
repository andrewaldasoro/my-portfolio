/**
 * Restores the saved color before the first paint.
 *
 * Its source is inlined in <head>, so it must not reference anything outside
 * its own body. It repeats the math of `readableText`; the tests compare both.
 */
export function applySavedTheme(): void {
  try {
    const background = localStorage.getItem("background-color");
    if (!background || !/^#[0-9a-f]{6}$/.test(background)) return;
    const channel = (start: number) => {
      const c = Number.parseInt(background.slice(start, start + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance =
      0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
    const { style } = document.documentElement;
    style.setProperty("--background-color", background);
    style.setProperty(
      "--color",
      (luminance + 0.05) ** 2 >= 0.0525 ? "#000000" : "#ffffff",
    );
  } catch {
    // Storage is blocked: keep the default color.
  }
}
