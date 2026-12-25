/** The day that passes while Lucas runs. Time is measured in points. */

export const DAY = 500;

/** When, which color, and how high the sun and the moon are, from 0 to 1. */
const HOURS = [
  [0, "#8fd0f0", 1, 0],
  [110, "#8fd0f0", 1, 0],
  [145, "#f7d794", 0.6, 0],
  [180, "#f2935c", 0.25, 0],
  [215, "#8a4f86", 0, 0],
  [250, "#17204a", 0, 1],
  [370, "#17204a", 0, 1],
  [400, "#6a4c8c", 0, 0],
  [435, "#f29c94", 0.25, 0],
  [465, "#f9dda0", 0.6, 0],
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

export function skyAt(points: number) {
  const time = points % DAY;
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
