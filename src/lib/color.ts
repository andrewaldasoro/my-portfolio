/** Light colors are easier to read with black text, dark ones with white. */
export type Tone = "light" | "dark";

/** Any color of the tone. */
export function randomColor(
  tone: Tone,
  random: () => number = Math.random,
): string {
  const value = Math.floor(random() * 0x1000000);
  const color = `#${value.toString(16).padStart(6, "0")}`;
  return toneOf(color) === tone ? color : randomColor(tone, random);
}

/** WCAG 2 relative luminance. */
function luminance(color: string): number {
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

/** Black or white, whichever is easier to read on the background. */
export function readableText(background: string): "#000000" | "#ffffff" {
  return contrastRatio(background, "#000000") >=
    contrastRatio(background, "#ffffff")
    ? "#000000"
    : "#ffffff";
}

export function toneOf(background: string): Tone {
  return readableText(background) === "#000000" ? "light" : "dark";
}
