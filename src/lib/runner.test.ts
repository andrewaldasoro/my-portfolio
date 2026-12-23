import { describe, expect, it } from "vitest";
import {
  createGame,
  DOG,
  duck,
  type Game,
  jump,
  KINDS,
  type Kind,
  score,
  step,
} from "./runner";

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
  it("ends at the first obstacle when the dog never jumps again", () => {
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

  // The first frame can carry a time from just before the press.
  it("never runs backwards", () => {
    const game = createGame(800);
    jump(game);
    step(game, -0.01, seeded(1));
    expect(score(game)).toBe(0);
    expect(game.distance).toBe(0);
  });

  it("forgets obstacles that have passed", () => {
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
    const met = new Set<Kind>();
    for (let seed = 1; seed <= 25; seed++) {
      const game = createGame(width);
      const random = seeded(seed);
      jump(game);
      for (let t = 0; t < 90 && game.phase === "running"; t += FRAME) {
        const next = game.obstacles.find((o) => o.x + o.width > DOG.x);
        const near = next ? next.x - DOG.x - DOG.width : Infinity;
        const flying = next !== undefined && next.y > 0;
        duck(game, flying && near < game.speed * 0.2);
        if (next && !flying && near < game.speed * 0.12) jump(game);
        step(game, FRAME, random);
        for (const o of game.obstacles) met.add(o.kind);
      }
      expect(game.phase, `seed ${seed}`).toBe("running");
    }
    expect([...met].sort()).toEqual(Object.keys(KINDS).sort());
  });

  it("starts with obstacles on the ground, to learn one thing at a time", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const game = createGame(800);
      const random = seeded(seed);
      jump(game);
      while (score(game) < 35) {
        game.height = 400; // Floats over everything.
        game.velocity = 0;
        step(game, FRAME, random);
        for (const o of game.obstacles) expect(o.y).toBe(0);
      }
    }
  });
});

describe("ducking", () => {
  /** A game where one obstacle comes and the player does one thing. */
  const meet = (kind: Kind, act: (game: Game, near: number) => void) => {
    const game = createGame(800);
    jump(game);
    run(game, 0.8);
    game.obstacles = [{ kind, x: 400, ...KINDS[kind] }];
    game.gap = 5000;
    while (game.phase === "running" && game.obstacles.length > 0) {
      act(game, (game.obstacles[0]?.x ?? 0) - DOG.x - DOG.width);
      step(game, FRAME, seeded(1));
    }
    return game.phase;
  };

  it("passes under birds, which stop a standing dog", () => {
    for (const kind of ["bird", "flock"] as const) {
      expect(
        meet(kind, () => {}),
        kind,
      ).toBe("over");
      expect(
        meet(kind, (game) => duck(game, true)),
        kind,
      ).toBe("running");
    }
  });

  it("does not help against anything on the ground", () => {
    for (const kind of ["hydrant", "bush", "cat"] as const)
      expect(
        meet(kind, (game) => duck(game, true)),
        kind,
      ).toBe("over");
  });

  it("is the only way past a flock", () => {
    for (let early = 0; early < 300; early += 5)
      expect(
        meet("flock", (game, near) => {
          if (near < early) jump(game);
        }),
        `jump ${early}px before`,
      ).toBe("over");
  });

  it("brings a jump down sooner", () => {
    const airtime = (low: boolean) => {
      const game = createGame(800);
      jump(game);
      let time = 0;
      do {
        if (time > 0.1) duck(game, low);
        step(game, FRAME, seeded(1));
        time += FRAME;
      } while (game.height > 0);
      return time;
    };
    expect(airtime(true)).toBeLessThan(airtime(false) * 0.75);
  });

  it("holds back a jump until the dog stands up", () => {
    const game = createGame(800);
    jump(game);
    run(game, 0.8);
    duck(game, true);
    jump(game);
    run(game, 0.1);
    expect(game.height).toBe(0);
    duck(game, false);
    jump(game);
    run(game, 0.1);
    expect(game.height).toBeGreaterThan(0);
  });
});
