import { describe, expect, it } from "vitest";
import { randomColor } from "./color";

describe("randomColor", () => {
  it("covers the whole range and always pads", () => {
    expect(randomColor(() => 0)).toBe("#000000");
    expect(randomColor(() => 0.9999999999)).toBe("#ffffff");
  });
});
