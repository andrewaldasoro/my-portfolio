import { describe, expect, it } from "vitest";
import {
  createGame,
  DOG,
  duck,
  type Game,
  jump,
  KINDS,
  type Kind,
  PAIR_SPACE,
  PAIRS_SINCE,
  SINCE,
  SMALL,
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

  it("counts the time, no matter how fast the dog runs", () => {
    for (const speed of [320, 640]) {
      const game = createGame(800);
      jump(game);
      game.gap = 1e6;
      game.speed = speed;
      run(game, 10);
      expect(game.seconds).toBeCloseTo(10, 1);
    }
  });

  it("does not jump ahead after a long pause", () => {
    const game = createGame(800);
    jump(game);
    step(game, 60, seeded(1));
    expect(score(game)).toBeLessThan(5);
    expect(game.seconds).toBeLessThan(0.1);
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
  // The narrowest is the game on a phone 320px wide.
  it.each([286, 800, 1200])("can always be won at %ipx wide", (width) => {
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

describe("obstacles", () => {
  const TOP_SPEED = 640;
  /** How fast the dog runs when the game reaches a score. */
  const speedAt = (points: number) =>
    Math.min(Math.sqrt(320 ** 2 + 2 * 8 * 40 * points), TOP_SPEED);

  /** In how many frames, one after another, a jump clears all of `kinds`. */
  const chances = (kinds: Kind[], speed: number) => {
    let count = 0;
    for (let early = 0; early < 40; early++) {
      const game = createGame(800);
      jump(game);
      run(game, 0.8);
      game.speed = speed;
      game.gap = 5000;
      let x = DOG.x + DOG.width + (early - 5) * speed * FRAME;
      game.obstacles = kinds.map((kind) => {
        const obstacle = { kind, x, ...KINDS[kind] };
        x += obstacle.width + PAIR_SPACE;
        return obstacle;
      });
      jump(game);
      while (game.phase === "running" && game.obstacles.length > 0)
        step(game, FRAME, seeded(1));
      if (game.phase === "running") count++;
    }
    return count;
  };

  const forJumping = (Object.keys(KINDS) as Kind[]).filter(
    (kind) => KINDS[kind].y === 0,
  );

  it.each(forJumping)("leaves time to jump over a %s", (kind) => {
    for (const speed of [speedAt(SINCE[kind]), TOP_SPEED])
      expect(chances([kind], speed), `at ${speed}`).toBeGreaterThanOrEqual(8);
  });

  it("leaves time to jump over any two in a row", () => {
    for (const first of SMALL)
      for (const second of SMALL)
        for (const speed of [speedAt(PAIRS_SINCE), TOP_SPEED])
          expect(
            chances([first, second], speed),
            `${first} and ${second} at ${speed}`,
          ).toBeGreaterThanOrEqual(8);
  });

  /** Everything that comes in a long run where the dog floats over it all. */
  const parade = (seed: number, until: number) => {
    const game = createGame(800);
    const random = seeded(seed);
    const all: { kind: Kind; at: number; x: number; right: number }[] = [];
    let known = new Set<object>();
    jump(game);
    while (score(game) < until) {
      game.height = 400;
      game.velocity = 0;
      step(game, FRAME, random);
      for (const o of game.obstacles)
        if (!known.has(o)) {
          const x = game.distance + o.x;
          all.push({ kind: o.kind, at: score(game), x, right: x + o.width });
        }
      known = new Set(game.obstacles);
    }
    return all;
  };

  it("brings something new until late in the run", () => {
    const first = new Map<Kind, number>();
    for (let seed = 1; seed <= 40; seed++)
      for (const { kind, at } of parade(seed, 500))
        first.set(kind, Math.min(first.get(kind) ?? Infinity, at));
    for (const kind of Object.keys(KINDS) as Kind[]) {
      const at = first.get(kind) ?? Infinity;
      expect(at, kind).toBeGreaterThanOrEqual(SINCE[kind]);
      expect(at, kind).toBeLessThan(SINCE[kind] + 60);
    }
    expect(SINCE.truck).toBeGreaterThanOrEqual(350);
  });

  it("puts two in a row only later", () => {
    let pairs = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const all = parade(seed, 500);
      all.forEach(({ x, at }, i) => {
        const before = all[i - 1];
        if (!before || x - before.right > 100) return;
        pairs++;
        expect(at).toBeGreaterThanOrEqual(PAIRS_SINCE);
      });
    }
    expect(pairs).toBeGreaterThan(20);
  });

  it("is mostly about jumping", () => {
    const all = Array.from({ length: 40 }, (_, i) => parade(i + 1, 240)).flat();
    const late = all.filter(({ at }) => at >= 90);
    const jumps = late.filter(({ kind }) => KINDS[kind].y === 0);
    const share = jumps.length / late.length;
    expect(share).toBeGreaterThan(0.6);
    expect(share).toBeLessThan(0.73);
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
    for (const kind of ["ball", "hydrant", "bush", "cat", "truck"] as const)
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
