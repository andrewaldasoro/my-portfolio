/**
 * Lucas, a boxer, as rows of dots. A figure is one BODY and one of LEGS.
 * Each letter is a color of COAT; a dot is empty.
 */

export const COAT: Record<string, string> = {
  k: "#22140d", // outline, eye and nose
  f: "#b9713a", // fawn
  s: "#94552a", // fawn in the shade
  d: "#3b2418", // mask and ears
  w: "#fff8ee", // chest, blaze and paws
};

export const BODY = [
  "..............kkkkk.....",
  "............kkffffwk....",
  "...........kddffffwwk...",
  "...........kdddffkfwkkk.",
  ".kk........kdddffkdddkkk",
  ".kfk.......kddffddddddkk",
  "..kfkkkkkkkkkkfffdddddk.",
  "..kffffffffffffffkdwwk..",
  "..kfffffffffffffffkkk...",
  "..kffffffffffffffwk.....",
  "..kfffffffffffffwwk.....",
  "..kffffssssffffwwwk.....",
  "..kfffkkkkksssfwwk......",
];

export const LEGS = {
  stand: [
    "..kfskfk...ksfkfk.......",
    "..kfkkfk...kskkfk.......",
    "..kwkkwk...kwkkwk.......",
    "..kkkkkk...kkkkkk.......",
  ],
  stretch: [
    ".kffskk.....kskffk......",
    "kffkskk......kskkfk.....",
    "kwk.kwk.......kwkkwk....",
    ".k...k.........k..k.....",
  ],
  gather: [
    "...kffsk..kfsffk........",
    "....kkffkkffkkk.........",
    "......kwwkwwk...........",
    ".......kkkkk............",
  ],
};

/** Lying low to pass under something. Goes with one of LOW_LEGS. */
export const LOW_BODY = [
  "..............kkkkkk....",
  ".kk.........kddffffwwk..",
  ".kfkkkkkkkkkkdddffkfwkkk",
  "..kffffffffffdddffkdddkk",
  "..kfffffffffffkfdddddddk",
  "..kfffffffffffffkddwwkk.",
  "..kffssssssfffwwwkkkk...",
];

export const LOW_LEGS = {
  stretch: [
    ".kfkkk.....kfkkfk.......",
    ".kwk.......kwk.kwk......",
    "..k.........k...k.......",
  ],
  gather: [
    "..kfkfk...kfkfk.........",
    "...kwkwk.kwkwk..........",
    "....k.k...k.k...........",
  ],
};

/** The short tail, up and to the side: replaces the start of rows 4 to 6. */
export const WAG = ["....", "kkk.", "kffk"];

/** Standing, as one SVG path per color, one unit per dot. */
export const portrait = Object.entries(COAT).map(([letter, color]) => ({
  color,
  path: [...BODY, ...LEGS.stand]
    .flatMap((row, y) =>
      [...row.matchAll(new RegExp(`${letter}+`, "g"))].map(
        ({ index, 0: dots }) =>
          `M${index} ${y}h${dots.length}v1h-${dots.length}z`,
      ),
    )
    .join(""),
}));
