import { describe, expect, it } from "vitest";
import { letterArt } from "./letter-art";
import {
  createWorld,
  knock,
  knockAll,
  putBack,
  step,
  type World,
} from "./loose-letters";

const ART = letterArt("404", "NOTFOUND");
const make = (gravity = 2000, cell = 30) =>
  createWorld(ART, { cell, width: 1100, height: 380, gravity });
const run = (world: World, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) step(world, 1 / 60);
};
const home = (world: World) =>
  world.letters.every((l) => !l.loose && l.x === l.homeX && l.y === l.homeY);

describe("loose letters", () => {
  it("start in place and stay there", () => {
    const world = make();
    expect(world.letters).toHaveLength(ART.replace(/\s/g, "").length);
    run(world, 1);
    expect(home(world)).toBe(true);
    expect(world.resting).toBe(true);
  });

  it("only fall near the touch", () => {
    const world = make();
    const [first] = world.letters;
    if (!first) throw new Error("no letters");
    knock(world, first.x, first.y, 5, 0, 0);
    expect(world.letters.filter((l) => l.loose)).toEqual([first]);
    expect(world.resting).toBe(false);
  });

  it.each([10, 20, 30])("pile up inside the stage at %ipx", (cell) => {
    const world = createWorld(ART, {
      cell,
      width: cell * 34,
      height: cell * 12.25,
      gravity: 2000,
    });
    knockAll(world);
    run(world, 12);
    expect(world.resting).toBe(true);
    for (const { x, y } of world.letters) {
      expect(x).toBeGreaterThanOrEqual(world.radius - 0.01);
      expect(x).toBeLessThanOrEqual(world.width - world.radius + 0.01);
      expect(y).toBeLessThanOrEqual(world.height - world.radius + 0.01);
    }
    const middle = world.height / 2;
    expect(world.letters.filter((l) => l.y < middle).length).toBeLessThan(5);
  });

  it("do not sit on top of each other", () => {
    const world = make();
    knockAll(world);
    run(world, 12);
    world.letters.forEach((a, i) => {
      for (const b of world.letters.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(
          world.radius * 1.7,
        );
    });
  });

  it("drift without gravity and never leave", () => {
    const world = make(0);
    knockAll(world);
    run(world, 2);
    const heights = world.letters.map((l) => l.y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(200);
    for (const { y } of world.letters) {
      expect(y).toBeGreaterThanOrEqual(world.radius - 0.01);
      expect(y).toBeLessThanOrEqual(world.height - world.radius + 0.01);
    }
  });

  it("go back exactly where they were", () => {
    const world = make();
    knockAll(world);
    run(world, 2);
    putBack(world);
    run(world, 3);
    expect(home(world)).toBe(true);
    expect(world.letters.every((l) => l.angle === 0)).toBe(true);
    expect(world.resting).toBe(true);
  });

  it("survive a violent throw and a long pause", () => {
    const world = make();
    knock(world, 500, 150, 1000, 1e6, -1e6);
    step(world, 60);
    run(world, 1);
    for (const l of world.letters) {
      expect(Number.isFinite(l.x + l.y + l.angle)).toBe(true);
      expect(l.x).toBeLessThanOrEqual(world.width);
    }
  });
});
