/**
 * Letters that hold a picture together until something touches them.
 * Distances are in CSS pixels, times in seconds. No drawing and no DOM.
 */

interface Letter {
  char: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  angle: number;
  /** Grows when loose: upright letters stand closer than turning ones. */
  radius: number;
  loose: boolean;
}

export interface World {
  letters: Letter[];
  width: number;
  height: number;
  /** Size of a letter in the pile. */
  radius: number;
  gravity: number;
  /** The letters are on their way home and pass through each other. */
  returning: boolean;
  /** Nothing moves, so there is nothing new to draw. */
  resting: boolean;
  quiet: number;
}

interface Stage {
  /** Width of one character of the picture. */
  cell: number;
  width: number;
  height: number;
  gravity: number;
}

/** Height of a character, relative to its width. */
export const LINE = 1.75;

const SUBSTEP = 1 / 120;
/** Longest step, so a paused tab does not make the letters jump. */
const MAX_STEP = 0.05;
const TOP_SPEED = 1500;
const BOUNCE = 0.4;
/** Hits faster than this also loosen the letter that was hit. */
const CHAIN_SPEED = 260;
const PASSES = 4;
/** Sizes of a letter in the picture and in the pile, in cells. */
const TIGHT = 0.48;
const ROOMY = 0.62;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export function createWorld(art: string, stage: Stage): World {
  const { cell, width, height, gravity } = stage;
  const letters = art.split("\n").flatMap((line, row) =>
    [...line].flatMap((char, column): Letter[] => {
      if (char === " ") return [];
      const x = (column + 0.5) * cell;
      const y = (row + 0.5) * cell * LINE;
      const still = { vx: 0, vy: 0, angle: 0, loose: false };
      const radius = cell * TIGHT;
      return [{ char, x, y, homeX: x, homeY: y, radius, ...still }];
    }),
  );
  return {
    letters,
    width,
    height,
    radius: cell * ROOMY,
    gravity,
    returning: false,
    resting: true,
    quiet: 0,
  };
}

function loosen(world: World, letter: Letter, vx: number, vy: number) {
  letter.loose = true;
  letter.vx = clamp(letter.vx + vx, -TOP_SPEED, TOP_SPEED);
  letter.vy = clamp(letter.vy + vy, -TOP_SPEED, TOP_SPEED);
  world.returning = false;
  world.resting = false;
  world.quiet = 0;
}

/** Pushes every letter within `reach` of a point. */
export function knock(
  world: World,
  x: number,
  y: number,
  reach: number,
  vx: number,
  vy: number,
): void {
  for (const letter of world.letters)
    if (Math.hypot(letter.x - x, letter.y - y) <= reach)
      loosen(world, letter, vx, vy);
}

export function knockAll(world: World, random = Math.random): void {
  for (const letter of world.letters)
    loosen(world, letter, (random() - 0.5) * 500, (random() - 0.7) * 400);
}

export function putBack(world: World): void {
  world.returning = true;
  world.resting = false;
}

export function step(world: World, seconds: number): void {
  if (world.resting) return;
  const time = Math.min(seconds, MAX_STEP);
  const steps = Math.max(1, Math.round(time / SUBSTEP));
  for (let i = 0; i < steps; i++)
    if (world.returning) goHome(world, time / steps);
    else fall(world, time / steps);
}

function goHome(world: World, h: number) {
  const pull = 1 - Math.exp(-9 * h);
  let away = 0;
  for (const letter of world.letters) {
    if (!letter.loose) continue;
    letter.x += (letter.homeX - letter.x) * pull;
    letter.y += (letter.homeY - letter.y) * pull;
    letter.angle -= letter.angle * pull;
    if (Math.hypot(letter.homeX - letter.x, letter.homeY - letter.y) > 0.5) {
      away++;
      continue;
    }
    letter.x = letter.homeX;
    letter.y = letter.homeY;
    letter.vx = letter.vy = letter.angle = 0;
    letter.radius = (world.radius / ROOMY) * TIGHT;
    letter.loose = false;
  }
  if (away > 0) return;
  world.returning = false;
  world.resting = true;
}

/**
 * Moves the letters, pushes them out of each other and the walls, and takes
 * the speed from where they ended up. This keeps a pile steady.
 */
function fall(world: World, h: number) {
  const { letters, radius, gravity, width, height } = world;
  const loose = letters.filter((letter) => letter.loose);
  const drag = Math.exp(-(gravity ? 0.4 : 0.25) * h);
  const before = loose.map((letter) => {
    letter.radius = Math.min(letter.radius + radius * h, radius);
    letter.vy += gravity * h;
    const { x, y, vx, vy } = letter;
    letter.x += vx * h;
    letter.y += vy * h;
    return { x, y, vx, vy };
  });

  for (let pass = 0; pass < PASSES; pass++) {
    for (const a of loose)
      for (const b of letters) {
        // A pair of loose letters comes up twice: handle it once.
        if (
          a === b ||
          (b.loose && a.homeY * 1e4 + a.homeX > b.homeY * 1e4 + b.homeX)
        )
          continue;
        separate(world, a, b);
      }
    for (const letter of loose) {
      letter.x = clamp(letter.x, radius, width - radius);
      letter.y = clamp(letter.y, gravity ? -1e4 : radius, height - radius);
    }
  }

  let fastest = 0;
  loose.forEach((letter, i) => {
    const old = before[i];
    if (!old) return;
    letter.vx = clamp((letter.x - old.x) / h, -TOP_SPEED, TOP_SPEED) * drag;
    letter.vy = clamp((letter.y - old.y) / h, -TOP_SPEED, TOP_SPEED) * drag;
    const onFloor = letter.y >= height - radius;
    const atWall = letter.x <= radius || letter.x >= width - radius;
    const atEdge = onFloor || (!gravity && letter.y <= radius);
    if (atEdge && Math.abs(old.vy) > 120) letter.vy = -old.vy * BOUNCE;
    if (atWall && Math.abs(old.vx) > 40) letter.vx = -old.vx * BOUNCE;
    if (onFloor && gravity) letter.vx *= Math.exp(-5 * h);
    // Rolls like a wheel, which is close enough for a letter.
    letter.angle += ((letter.x - old.x) / radius) * 0.6;
    fastest = Math.max(fastest, Math.hypot(letter.vx, letter.vy));
  });

  world.quiet = fastest < 12 ? world.quiet + h : 0;
  if (world.quiet > 0.3) world.resting = true;
}

function separate(world: World, a: Letter, b: Letter) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || 0.001;
  const overlap = a.radius + b.radius - distance;
  if (overlap <= 0) return;
  const nx = dx / distance;
  const ny = dy / distance;
  if (!b.loose) {
    if (a.vx * nx + a.vy * ny > CHAIN_SPEED)
      loosen(world, b, a.vx * 0.4, a.vy * 0.4);
    a.x -= nx * overlap;
    a.y -= ny * overlap;
    return;
  }
  a.x -= (nx * overlap) / 2;
  a.y -= (ny * overlap) / 2;
  b.x += (nx * overlap) / 2;
  b.y += (ny * overlap) / 2;
}
