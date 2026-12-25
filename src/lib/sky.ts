/** The day that passes while Lucas runs. Time is in seconds. */

export const DAY = 120;

/** When, which color, and how high the sun and the moon are, from 0 to 1. */
const HOURS = [
  [0, "#8fd0f0", 1, 0],
  [25, "#8fd0f0", 1, 0],
  [37, "#f7d794", 0.6, 0],
  [46, "#f2935c", 0.25, 0],
  [54, "#8a4f86", 0, 0],
  [62, "#17204a", 0, 1],
  [90, "#17204a", 0, 1],
  [98, "#6a4c8c", 0, 0],
  [106, "#f29c94", 0.25, 0],
  [113, "#f9dda0", 0.6, 0],
  [DAY, "#8fd0f0", 1, 0],
] as const;

/** A color on the way from one to another. */
export function blend(from: string, to: string, share: number): string {
  const channel = (start: number) => {
    const [a = 0, b = 0] = [from, to].map((color) =>
      Number.parseInt(color.slice(start, start + 2), 16),
    );
    return Math.round(a + (b - a) * share)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

export function skyAt(seconds: number) {
  const time = seconds % DAY;
  const next = HOURS.findIndex(([at]) => at > time);
  const [start, from, sun, moon] = HOURS[next - 1] ?? HOURS[0];
  const [end, to, nextSun, nextMoon] = HOURS[next] ?? HOURS[0];
  const share = (time - start) / (end - start);
  return {
    color: blend(from, to, share),
    sun: sun + (nextSun - sun) * share,
    moon: moon + (nextMoon - moon) * share,
  };
}
