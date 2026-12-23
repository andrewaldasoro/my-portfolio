/** Rules of the game with Lucas. Distances are in CSS pixels, times in seconds. */

import { BIRD, BUSH, CAT, FLOCK, HYDRANT } from "./obstacles";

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

export type Kind = "hydrant" | "bush" | "cat" | "bird" | "flock";

const onGround = (rows: readonly string[]) => ({
  y: 0,
  width: (rows[0]?.length ?? 0) * DOT,
  height: rows.length * DOT,
});
const bird = { ...onGround(BIRD[0]), y: FLIGHT };

export const KINDS: Record<Kind, { y: number; width: number; height: number }> =
  {
    hydrant: onGround(HYDRANT),
    bush: onGround(BUSH),
    cat: onGround(CAT),
    bird,
    // Taller than the highest jump: the only way is under it.
    flock: {
      y: FLIGHT,
      width: bird.width + Math.max(...FLOCK.map(([x]) => x)) * DOT,
      height: bird.height + Math.max(...FLOCK.map(([, y]) => y)) * DOT,
    },
  };

/** The score at which each kind starts to appear. */
const SINCE: Record<Kind, number> = {
  hydrant: 0,
  bush: 0,
  cat: 0,
  bird: 40,
  flock: 90,
};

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

export function step(
  game: Game,
  seconds: number,
  random: () => number = Math.random,
): void {
  if (game.phase !== "running") return;
  const time = Math.max(0, Math.min(seconds, MAX_STEP));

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
    const kinds = (Object.keys(KINDS) as Kind[]).filter(
      (kind) => score(game) >= SINCE[kind],
    );
    const kind = kinds[Math.floor(random() * kinds.length)] ?? "bush";
    const { width } = KINDS[kind];
    game.obstacles.push({ kind, x: game.width, ...KINDS[kind] });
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
