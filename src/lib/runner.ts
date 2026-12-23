/** Rules of the game with Lucas. Distances are in CSS pixels, times in seconds. */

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
/** What the letters say, over and over. */
const MESSAGE = ["GOOD", "BOY", "LUCAS"];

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
  /** The word and letter of the message that come next. */
  word: number;
  letter: number;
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
    word: 0,
    letter: 0,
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
    // Three at once only when the dog is fast enough to clear them.
    const longest = game.speed < 420 ? 2 : 3;
    const word = MESSAGE[game.word] ?? "";
    const text = word.slice(
      game.letter,
      game.letter + 1 + Math.floor(random() * longest),
    );
    game.letter += text.length;
    if (game.letter >= word.length) {
      game.word = (game.word + 1) % MESSAGE.length;
      game.letter = 0;
    }
    const width = text.length * LETTER.width;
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
