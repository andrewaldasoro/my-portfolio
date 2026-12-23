/** Rules of the dog game. Distances are in CSS pixels, times in seconds. */

export const DOG = { x: 32, width: 60, height: 42 };
export const LETTER = { width: 26, height: 38 };

const GRAVITY = 2400;
const JUMP = 760;
const START_SPEED = 320;
const TOP_SPEED = 640;
const ACCELERATION = 8;
/** Longest step, so a paused tab does not throw the dog into a letter. */
const MAX_STEP = 0.05;
/** The drawings have empty corners: a near miss should count as a miss. */
const MERCY = 8;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

interface Obstacle {
  x: number;
  width: number;
  text: string;
}

export interface Game {
  phase: "ready" | "running" | "over";
  /** Visible width: letters come in from here. */
  width: number;
  /** The dog's height above the ground. */
  height: number;
  velocity: number;
  speed: number;
  distance: number;
  obstacles: Obstacle[];
  /** Distance left until the next letters appear. */
  gap: number;
}

export function createGame(width: number): Game {
  return {
    phase: "ready",
    width,
    height: 0,
    velocity: 0,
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
  if (game.phase === "running" && game.height === 0) game.velocity = JUMP;
}

export function step(
  game: Game,
  seconds: number,
  random: () => number = Math.random,
): void {
  if (game.phase !== "running") return;
  const time = Math.min(seconds, MAX_STEP);

  game.height += game.velocity * time - (GRAVITY * time ** 2) / 2;
  game.velocity -= GRAVITY * time;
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
    // Long words only once the dog is fast enough to clear them.
    const longest = game.speed < 420 ? 2 : 3;
    const count = 1 + Math.floor(random() * longest);
    const text = Array.from(
      { length: count },
      () => LETTERS[Math.floor(random() * LETTERS.length)],
    ).join("");
    const width = count * LETTER.width;
    game.obstacles.push({ x: game.width, width, text });
    // Always leaves time to land and jump again.
    game.gap = width + game.speed * (0.85 + random() * 0.9);
  }

  const left = DOG.x + MERCY;
  const right = DOG.x + DOG.width - MERCY;
  if (
    game.height < LETTER.height - MERCY / 2 &&
    game.obstacles.some(({ x, width }) => x < right && x + width > left)
  )
    game.phase = "over";
}
