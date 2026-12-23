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
