import { afterEach, describe, expect, it, vi } from "vitest";
import { readableText } from "./color";
import { applySavedTheme } from "./theme-init";

/** Runs the function the way the page does: from its source, with no imports. */
function runInlined(getItem: (key: string) => string | null) {
  const style = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem });
  vi.stubGlobal("document", {
    documentElement: {
      style: { setProperty: (k: string, v: string) => style.set(k, v) },
    },
  });
  new Function(`(${applySavedTheme.toString()})()`)();
  return style;
}

afterEach(() => vi.unstubAllGlobals());

describe("applySavedTheme", () => {
  it.each(["#808080", "#7f7f7f", "#757575", "#0000ff", "#ff6347", "#f5ce4d"])(
    "applies %s with the same text color as readableText",
    (color) => {
      const style = runInlined((key) =>
        key === "background-color" ? color : null,
      );
      expect(style.get("--background-color")).toBe(color);
      expect(style.get("--color")).toBe(readableText(color));
    },
  );

  it.each([null, "garbage", "#abc"])("ignores the saved value %s", (value) => {
    expect(runInlined(() => value).size).toBe(0);
  });

  it("does nothing when storage is blocked", () => {
    const style = runInlined(() => {
      throw new Error("SecurityError");
    });
    expect(style.size).toBe(0);
  });
});
