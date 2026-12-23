import { describe, expect, it } from "vitest";
import { letterArt, rewrite, shorten } from "./letter-art";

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

describe("rewrite", () => {
  const letters = (text: string) => rewrite("## #\n # ##", text);

  it("keeps the picture and changes its letters", () => {
    expect(letters("/a/bc/")).toBe("AB C\n A BC");
  });

  it("uses only the start of a very long text", () => {
    expect(letters("x".repeat(100_000))).toBe("XX X\n X XX");
  });

  it("treats an emoji as one letter and skips invisible characters", () => {
    expect(letters("\u202e\u200b🐶a")).toBe("🐶A 🐶\n A 🐶A");
  });

  it("changes nothing when there is nothing to write with", () => {
    expect(letters("/ /")).toBe("## #\n # ##");
  });
});

describe("shorten", () => {
  it("leaves short text alone", () => {
    expect(shorten("/projects/nope", 20)).toBe("/projects/nope");
  });

  it("keeps the start and the end of long text", () => {
    const short = shorten(`/start${"-".repeat(5000)}end`, 21);
    expect(short).toHaveLength(21);
    expect(short).toMatch(/^\/start-+…-+end$/);
  });

  it("never cuts an emoji in half", () => {
    expect(shorten("🐶".repeat(50), 5)).toBe("🐶🐶…🐶🐶");
  });
});
