/** The dog, as rows of dots. A figure is one HEAD followed by one of LEGS. */

export const HEAD = [
  "............####....",
  "...........######...",
  "#..........##.####..",
  "#..........########.",
  "##.........########.",
  ".##.......######....",
  "..##############....",
  "..##############....",
  "..#############.....",
  "..#############.....",
];

export const LEGS = {
  stand: [
    "..##.##...##.##.....",
    "..##.##...##.##.....",
    "..##.##...##.##.....",
  ],
  back: [
    "..###.......###.....",
    ".##..........##.....",
    ".#............##....",
  ],
  front: [
    "...####...####......",
    ".....##..##.........",
    "......#..#..........",
  ],
};

/** Replaces the first dots of rows 2 to 5, where the tail is. */
export const TAIL_OUT = ["....", "....", "###.", ".##."];

/** The standing dog as the outline of an SVG path, one unit per dot. */
export const dogPath = [...HEAD, ...LEGS.stand]
  .flatMap((row, y) =>
    [...row.matchAll(/#+/g)].map(
      ({ index, 0: dots }) =>
        `M${index} ${y}h${dots.length}v1h-${dots.length}z`,
    ),
  )
  .join("");
