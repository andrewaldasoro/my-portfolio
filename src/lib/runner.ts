/** Rules of the game with Lucas. Distances are in CSS pixels, times in seconds. */

import {
  BALL,
  BIRD,
  BUSH,
  CAN,
  CAT,
  FENCE,
  FLOCK,
  HYDRANT,
  PUDDLE,
  TRUCK,
} from "./obstacles";

/** Size of one dot of the drawings. */
export const DOT = 2.5;
export const DOG = { x: 32, width: 60, height: 42, lowHeight: 25 };

const GRAVITY = 2400;
/** Ducking in the air brings the dog down this many times faster. */
const DIVE = 3;
const JUMP = 760;
const START_SPEED = 320;
const TOP_SPEED = 640;
const ACCELERATION = 8;
/** Longest step, so a paused tab does not throw the dog into something. */
const MAX_STEP = 0.05;
/** The drawings have empty corners: a near miss should count as a miss. */
const MERCY = 8;
/** How high birds fly: over a dog lying low, into a standing one. */
const FLIGHT = 30;

/** What stands on the ground, to jump over. */
export const GROUND = {
  ball: BALL,
  hydrant: HYDRANT,
  bush: BUSH,
  cat: CAT,
  puddle: PUDDLE,
  can: CAN,
  fence: FENCE,
  truck: TRUCK,
};
export type Kind = keyof typeof GROUND | "bird" | "flock";

const onGround = (rows: readonly string[]) => ({
  y: 0,
  width: Math.max(...rows.map((row) => row.length)) * DOT,
  height: rows.length * DOT,
});
/** How far a flock reaches beyond one bird: across (0) or up (1). */
const spread = (axis: 0 | 1) => Math.max(...FLOCK.map((at) => at[axis])) * DOT;
const bird = { ...onGround(BIRD[0]), y: FLIGHT };

export const KINDS: Record<Kind, { y: number; width: number; height: number }> =
  {
    ...(Object.fromEntries(
      Object.entries(GROUND).map(([kind, rows]) => [kind, onGround(rows)]),
    ) as Record<keyof typeof GROUND, ReturnType<typeof onGround>>),
    bird,
    // Taller than the highest jump: the only way is under it.
    flock: {
      y: FLIGHT,
      width: bird.width + spread(0),
      height: bird.height + spread(1),
    },
  };

/** The score at which each kind starts to appear. */
export const SINCE: Record<Kind, number> = {
  ball: 0,
  hydrant: 0,
  bush: 0,
  cat: 0,
  bird: 40,
  puddle: 60,
  flock: 90,
  can: 120,
  fence: 180,
  truck: 350,
};

/** Small enough to come two in a row, for one jump over both. */
export const SMALL: Kind[] = ["ball", "hydrant", "bush", "cat"];
export const PAIRS_SINCE = 250;
/** Too narrow to land in. */
export const PAIR_SPACE = 20;
const PAIR_SHARE = 0.4;
/** The rest is for jumping. */
const FLYING_SHARE = 1 / 3;

interface Obstacle {
  kind: Kind;
  x: number;
  /** Space between it and the ground. */
  y: number;
  width: number;
  height: number;
}

export interface Game {
  phase: "ready" | "running" | "over";
  /** Visible width: obstacles come in from here. */
  width: number;
  /** The dog's height above the ground. */
  height: number;
  velocity: number;
  /** Whether the player asks the dog to stay low. */
  low: boolean;
  speed: number;
  distance: number;
  /** How long the run has lasted. */
  seconds: number;
  obstacles: Obstacle[];
  /** Distance left until the next obstacle appears. */
  gap: number;
}

export function createGame(width: number): Game {
  return {
    phase: "ready",
    width,
    height: 0,
    velocity: 0,
    low: false,
    speed: START_SPEED,
    distance: 0,
    seconds: 0,
    obstacles: [],
    gap: START_SPEED * 0.5,
  };
}

export const score = (game: Game) => Math.floor(game.distance / 40);

/** Starts the game when it is waiting. */
export function jump(game: Game): void {
  if (game.phase === "ready") game.phase = "running";
  if (game.phase === "running" && game.height === 0 && !game.low)
    game.velocity = JUMP;
}

/** Lies low, or falls faster when in the air, for as long as `low` is true. */
export function duck(game: Game, low: boolean): void {
  game.low = low && game.phase === "running";
}

export const isLow = (game: Game) => game.low && game.height === 0;

/** Brings in what comes next and returns how wide it is. */
function send(game: Game, random: () => number): number {
  const pick = (kinds: Kind[]) =>
    kinds[Math.floor(random() * kinds.length)] ?? "bush";
  const points = score(game);
  const flies = random() < FLYING_SHARE && points >= SINCE.bird;
  const kinds = [
    pick(
      (Object.keys(KINDS) as Kind[]).filter(
        (kind) => points >= SINCE[kind] && KINDS[kind].y > 0 === flies,
      ),
    ),
  ];
  if (
    points >= PAIRS_SINCE &&
    SMALL.includes(kinds[0] as Kind) &&
    random() < PAIR_SHARE
  )
    kinds.push(pick(SMALL));

  let width = -PAIR_SPACE;
  for (const kind of kinds) {
    width += PAIR_SPACE;
    game.obstacles.push({ kind, x: game.width + width, ...KINDS[kind] });
    width += KINDS[kind].width;
  }
  return width;
}

export function step(
  game: Game,
  seconds: number,
  random: () => number = Math.random,
): void {
  if (game.phase !== "running") return;
  const time = Math.max(0, Math.min(seconds, MAX_STEP));
  game.seconds += time;

  const gravity = game.low ? GRAVITY * DIVE : GRAVITY;
  game.height += game.velocity * time - (gravity * time ** 2) / 2;
  game.velocity -= gravity * time;
  if (game.height <= 0) {
    game.height = 0;
    game.velocity = 0;
  }

  game.speed = Math.min(game.speed + ACCELERATION * time, TOP_SPEED);
  const moved = game.speed * time;
  game.distance += moved;
  game.gap -= moved;
  for (const obstacle of game.obstacles) obstacle.x -= moved;
  game.obstacles = game.obstacles.filter(({ x, width }) => x + width > 0);

  if (game.gap <= 0) {
    const width = send(game, random);
    // Always leaves time to land and jump again.
    game.gap = width + game.speed * (0.85 + random() * 0.9);
  }

  const left = DOG.x + MERCY;
  const right = DOG.x + DOG.width - MERCY;
  const bottom = game.height + MERCY / 2;
  const top =
    game.height + (isLow(game) ? DOG.lowHeight : DOG.height) - MERCY / 2;
  const hit = game.obstacles.some(
    ({ x, y, width, height }) =>
      x < right && x + width > left && y < top && y + height > bottom,
  );
  if (hit) game.phase = "over";
}
