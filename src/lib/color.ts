export function randomColor(random: () => number = Math.random): string {
  const value = Math.floor(random() * 0x1000000);
  return `#${value.toString(16).padStart(6, "0")}`;
}
