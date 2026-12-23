import { describe, expect, it } from "vitest";
import { letterArt } from "./letter-art";

describe("letterArt", () => {
  it("draws a word out of letters", () => {
    const art = letterArt("404", "NOTFOUND");
    const lines = art.split("\n");
    expect(new Set(lines.map((line) => line.length)).size).toBe(1);
    expect(art.replace(/[NOTFUD\s]/g, "")).toBe("");
    expect(lines[0]?.trim()).not.toBe("");
  });

  it("rejects a character it cannot draw", () => {
    expect(() => letterArt("?", "X")).toThrow("?");
  });
});
