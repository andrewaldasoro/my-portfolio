/** What Lucas meets on his way, as rows of dots. Letters are INK colors. */

export const INK: Record<string, string> = {
  k: "#22140d", // outline
  w: "#fff8ee",
  r: "#d8402f", // hydrant and berries
  R: "#a32a1d",
  g: "#4f9a4a", // leaves
  G: "#35713a",
  h: "#7cbf6b",
  c: "#8d8f99", // cat
  l: "#c3c6cf", // metal in the light
  y: "#f7d84a",
  b: "#5f7fb5", // bird, water and glass
  n: "#2f5fa8", // stripe of the truck
  o: "#f08a24",
};

/** Floats up from Lucas every hundred points. */
export const BONE = [
  ".kkk......kkk.",
  "kwwwk....kwwwk",
  "kwwwwkkkkwwwwk",
  ".kwwwwwwwwwwk.",
  "kwwwwkkkkwwwwk",
  "kwwwk....kwwwk",
  ".kkk......kkk.",
];

export const HYDRANT = [
  "...kkkk...",
  "..krrrrk..",
  ".kkkkkkkk.",
  "..krwrRk..",
  "..krwrRk..",
  "kkkrwrRkkk",
  "krrrwrrrRk",
  "krrrwrrrRk",
  "kkkrwrRkkk",
  "..krwrRk..",
  "..krwrRk..",
  "..krrrRk..",
  ".kkkkkkkk.",
  ".krrrrrRk.",
  ".kkkkkkkk.",
];

export const BUSH = [
  "......kkkk........",
  "....kkggggkk.kk...",
  "...kggghggggkggk..",
  "..kgghgggggggghgk.",
  ".kgggggGggrgggggk.",
  ".kghggggggggGggggk",
  "kggggrgggggggghggk",
  "kgGggggghggggggggk",
  "kggggGggggrggGgggk",
  ".kGgggGgggGggggGk.",
  "..kkkkkkkkkkkkkk..",
];

export const CAT = [
  "..k...k........",
  ".kck.kck.......",
  ".kcckcck....kk.",
  ".kcccccck..kck.",
  "kcyccycck..kck.",
  "kccccccck..kck.",
  "kcwwwccck..kck.",
  ".kkccckkk..kck.",
  "..kccccccckkck.",
  "..kcccccccccck.",
  "..kwccccccccck.",
  "..kwcckcccccck.",
  "..kwckkcccccck.",
  "..kkkkkkkkkkkk.",
];

/** A tennis ball somebody left behind. */
export const BALL = [
  "..kkkk..",
  ".kywyyk.",
  "kywyyyyk",
  "kwyyyywk",
  "kyyyywyk",
  "kyyywyyk",
  ".kywyyk.",
  "..kkkk..",
];

export const PUDDLE = [
  "....kkkkkkkkkkkkkkkkkkkkkkkkkkkk....",
  ".kkkbbbwwwwbbbbbbbbbbbbbbwwbbbbbkkk.",
  "kbbbbbbbbbbbbbwwwwwwbbbbbbbbbbbbbbbk",
  ".kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.",
];

const RIBS = ".klcclcclccck.";
const HOOP = ".kkkkkkkkkkkk.";
export const CAN = [
  ".....kkkk.....",
  "....k....k....",
  HOOP,
  "kllllllcccccck",
  "kkkkkkkkkkkkkk",
  ...Array<string[]>(3).fill([RIBS, RIBS, RIBS, RIBS, RIBS, HOOP]).flat(),
  RIBS,
  RIBS,
  HOOP,
];

/** One picket, six times. */
export const FENCE = [
  "..k...",
  ".kwk..",
  "kwwwk.",
  "kwwwk.",
  "kwwwkk",
  "kwwwll",
  "kwwwkk",
  "kwwwk.",
  "kwwwk.",
  "kwwwkk",
  "kwwwll",
  "kwwwkk",
  "kwwwk.",
  "kkkkk.",
].map((row) => row.repeat(6));

export const TRUCK = [
  "..........kkkkkkkkkkkkkkkkkkkkkkkkkkkkk.",
  ".........kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk",
  ".........kwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk",
  ".....kkkkkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk",
  "....kbbbbkwwwwwwwkkkkkkkkkkkkkkkwwwwwwwk",
  "....kbwbbkwwwwwwwkwkwwwwwwwwwkwkwwwwwwwk",
  "...kbwbbbkwwwwwwwkwwkwwwwwwwkwwkwwwwwwwk",
  "...kbbbbbkwwwwwwwkwwwkwwwwwkwwwkwwwwwwwk",
  "...kbbbbbkwwwwwwwkwwwwkkkkkwwwwkwwwwwwwk",
  "..kbbbbbbkwwwwwwwkwwwwwwrwwwwwwkwwwwwwwk",
  "..kbbbbbbkwwwwwwwkwwwwwwwwwwwwwkwwwwwwwk",
  "..kbbbbbbkwwwwwwwkkkkkkkkkkkkkkkwwwwwwwk",
  "..kkkkkkkkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk",
  ".kwwwwwwwkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk",
  "kwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk",
  "kwwwwwwwwkrrrrrrrrrrrrrrrrrrrrrrrrrrrrrk",
  "kywwwwwkwknnnnnnnnnnnnnnnnnnnnnnnnnnnnnk",
  "kywwwwwwwknnnnnnnnnnnnnnnnnnnnnnnnnnnnnk",
  "kwwwwwwwwkwwwwwwwwwwwwwwwwwwwwwwwwwwwwwk",
  "kwwkkkkwwkwwwwwwwwwwwwwwwwwwkkkkkwwwwwwk",
  "kwkkkkkkwkwwwwwwwwwwwwwwwwwkkkkkkkwwwwwk",
  "kkkkcckkkkkkkkkkkkkkkkkkkkkkkcckkkkkkkkk",
  "..kkcckk..................kkkcckkk......",
  "..kkkkkk...................kkkkkk.......",
  "...kkkk.....................kkkk........",
];

/** Two frames: wings up and wings down. */
export const BIRD = [
  [
    "......kk......",
    ".....kbbk.....",
    ".....kbbbk....",
    "..kkkkbbbkk...",
    ".kbkwbbbbbbkkk",
    "okbbbbbbbbbbbk",
    ".kkwwwwwwwkkk.",
    "...kkkkkkk....",
    "..............",
  ],
  [
    "..............",
    "..............",
    "..kkkkkkkkk...",
    ".kbkwbbbbbbkkk",
    "okbbbbbbbbbbbk",
    ".kkwwbbbwwkkk.",
    "...kkbbbkk....",
    ".....kbbk.....",
    "......kk......",
  ],
] as const;

/** Where each bird of a flock flies, in dots from its lower left corner. */
export const FLOCK = [
  [0, 0],
  [8, 14],
  [0, 28],
  [8, 42],
] as const;
