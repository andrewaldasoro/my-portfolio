import { describe, expect, it } from "vitest";
import { createGame, type Game, jump, score, step } from "./runner";

/** Repeatable random numbers, so a failure can be replayed. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const FRAME = 1 / 60;
const run = (game: Game, seconds: number, random = seeded(1)) => {
  for (let t = 0; t < seconds; t += FRAME) step(game, FRAME, random);
};

describe("jumping", () => {
  it("starts the game", () => {
    const game = createGame(800);
    run(game, 1);
    expect(game.phase).toBe("ready");
    expect(score(game)).toBe(0);
    jump(game);
    expect(game.phase).toBe("running");
  });

  it("leaves the ground and lands again", () => {
    const game = createGame(800);
    jump(game);
    run(game, 0.2);
    expect(game.height).toBeGreaterThan(50);
    run(game, 0.6);
    expect(game.height).toBe(0);
  });

  it("does nothing in the air", () => {
    const once = createGame(800);
    const twice = createGame(800);
    for (const game of [once, twice]) {
      jump(game);
      run(game, 0.2);
    }
    jump(twice);
    run(once, 0.1);
    run(twice, 0.1);
    expect(twice.height).toBe(once.height);
  });
});

describe("running", () => {
  it("ends at the first letter when the dog never jumps again", () => {
    const game = createGame(800);
    jump(game);
    run(game, 10);
    expect(game.phase).toBe("over");
    const final = score(game);
    run(game, 1);
    expect(score(game)).toBe(final);
  });

  it("gets faster, up to a limit", () => {
    const game = createGame(800);
    jump(game);
    const start = game.speed;
    game.obstacles = [];
    for (let i = 0; i < 60 * 300; i++) {
      step(game, FRAME, seeded(1));
      game.obstacles = [];
    }
    expect(game.speed).toBeGreaterThan(start * 1.5);
    expect(game.speed).toBeLessThanOrEqual(640);
  });

  it("does not jump ahead after a long pause", () => {
    const game = createGame(800);
    jump(game);
    step(game, 60, seeded(1));
    expect(score(game)).toBeLessThan(5);
  });

  it("forgets letters that have passed", () => {
    const game = createGame(800);
    jump(game);
    for (let i = 0; i < 60 * 60; i++) {
      game.height = 200; // Floats over everything.
      game.velocity = 0;
      step(game, FRAME, seeded(i + 1));
    }
    expect(game.phase).toBe("running");
    expect(game.obstacles.length).toBeLessThan(10);
  });

  // A player with good timing must always be able to go on.
  it.each([320, 800, 1200])("can always be won at %ipx wide", (width) => {
    for (let seed = 1; seed <= 25; seed++) {
      const game = createGame(width);
      const random = seeded(seed);
      jump(game);
      for (let t = 0; t < 90 && game.phase === "running"; t += FRAME) {
        const next = game.obstacles.find((o) => o.x + o.width > 32);
        if (next && next.x - 90 < game.speed * 0.12) jump(game);
        step(game, FRAME, random);
      }
      expect(game.phase, `seed ${seed}`).toBe("running");
    }
  });
});

describe("letters", () => {
  it("spell the message again and again, one word at a time", () => {
    const game = createGame(800);
    const seen: Game["obstacles"] = [];
    const random = seeded(7);
    jump(game);
    while (seen.map((o) => o.text).join("").length < 24) {
      game.height = 200; // Floats over everything.
      game.velocity = 0;
      step(game, FRAME, random);
      for (const o of game.obstacles) if (!seen.includes(o)) seen.push(o);
    }
    const texts = seen.map((o) => o.text);
    expect(texts.join("")).toMatch(/^GOODBOYLUCASGOODBOYLUCAS/);
    for (const text of texts) expect("GOOD BOY LUCAS").toContain(text);
  });
});
