const SHAPES: Record<string, string[]> = {
  "0": [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  "4": ["#   #", "#   #", "#   #", "#####", "    #", "    #", "    #"],
  O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  F: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#    "],
};

/** Characters are taller than wide, so every dot takes two of them. */
const SCALE = 2;

/** Draws `word` as a picture made of the letters of `ink`, repeated. */
export function letterArt(word: string, ink: string): string {
  const shapes = [...word].map((char) => {
    const shape = SHAPES[char];
    if (!shape) throw new Error(`There is no drawing for "${char}"`);
    return shape;
  });
  const height = shapes[0]?.length ?? 0;
  const width = (shapes.length * 6 - 1) * SCALE;
  let used = 0;
  let art = "";
  for (let y = 0; y < height; y++) {
    if (y > 0) art += "\n";
    for (let x = 0; x < width; x++) {
      const column = Math.floor(x / SCALE);
      const pixel = shapes[Math.floor(column / 6)]?.[y]?.[column % 6];
      art += pixel === "#" ? ink[used++ % ink.length] : " ";
    }
  }
  return art;
}

/** Letters, numbers, punctuation and symbols: what leaves a mark on screen. */
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

/** Writes a picture again with the letters of `text`, leaving out slashes. */
export function rewrite(art: string, text: string): string {
  const needed = art.replace(/\s/g, "").length;
  // Two units per character is the most any letter or emoji takes.
  const ink = [...text.slice(0, needed * 4).toUpperCase()]
    .filter((char) => char !== "/" && VISIBLE.test(char))
    .slice(0, needed);
  if (ink.length === 0) return art;
  let used = 0;
  return art.replace(/\S/g, () => ink[used++ % ink.length] ?? "");
}

/** Cuts the middle out of a text longer than `max` characters. */
export function shorten(text: string, max: number): string {
  const chars = [...text];
  if (chars.length <= max) return text;
  const end = Math.floor((max - 1) / 2);
  return `${chars.slice(0, max - 1 - end).join("")}…${chars.slice(-end).join("")}`;
}

/** Undoes the encoding of an address when it can. */
export function readAddress(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    // Not valid text once decoded: use it as it was typed.
    return path;
  }
}
