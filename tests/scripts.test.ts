// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrastRatio } from "../src/lib/color";
import {
  $,
  button,
  fakeBrowser,
  open,
  text,
  trackListeners,
} from "./built-page";

let endPage = () => {};

const root = () => document.documentElement;
const color = (name = "--background-color") =>
  getComputedStyle(root()).getPropertyValue(name).trim();
const press = (key: string, target: EventTarget = document.body) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      code: key === " " ? "Space" : `Key${key.toUpperCase()}`,
      bubbles: true,
      cancelable: true,
    }),
  );

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  fakeBrowser();
  endPage = trackListeners();
});
afterEach(() => {
  endPage();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("colors", () => {
  const start = async () => {
    open("/");
    await import("../src/scripts/colors");
  };

  it("applies, marks and remembers a chosen color", async () => {
    await start();
    button("Midnight").click();
    expect(color()).toBe("#1d2b53");
    expect(color("--color")).toBe("#ffffff");
    expect(button("Midnight").ariaPressed).toBe("true");
    expect(button("Sunflower").ariaPressed).toBe("false");
    expect(localStorage.getItem("background-color")).toBe("#1d2b53");
  });

  it("keeps surprises readable and undoes them one by one", async () => {
    await start();
    const first = color();
    expect(button("Undo").disabled).toBe(true);
    for (let i = 0; i < 20; i++) {
      button("🎲 Surprise me").click();
      expect(contrastRatio(color(), color("--color"))).toBeGreaterThan(4.5);
    }
    for (let i = 0; i < 20; i++) button("Undo").click();
    expect(color()).toBe(first);
    expect(button("Undo").disabled).toBe(true);
  });

  it("undoes a whole drag in the color picker at once", async () => {
    await start();
    const first = color();
    const own = $<HTMLInputElement>("#own-color");
    for (const value of ["#336699", "#336688", "#336677"]) {
      own.value = value;
      own.dispatchEvent(new Event("input"));
    }
    own.dispatchEvent(new Event("change"));
    expect(color()).toBe("#336677");
    button("Undo").click();
    expect(color()).toBe(first);
  });

  it("still works when storage is blocked", async () => {
    vi.stubGlobal("localStorage", {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    });
    await start();
    button("Midnight").click();
    expect(color()).toBe("#1d2b53");
  });

  it("takes the newest color on a page that waited in the background", async () => {
    await start();
    localStorage.setItem("background-color", "#123456");
    document.dispatchEvent(new Event("prerenderingchange"));
    expect(color()).toBe("#123456");
  });
});

describe("the hidden page", () => {
  it.each(["lucas", "hot dog", "DOG"])("opens by typing %s", async (word) => {
    open("/projects/");
    const go = vi.spyOn(location, "assign").mockImplementation(() => {});
    await import("../src/scripts/secret");
    for (const key of word) press(key);
    expect(go).toHaveBeenCalledExactlyOnceWith("/lucas/");
  });

  it("stays closed while writing in a field", async () => {
    open("/format-text/");
    const go = vi.spyOn(location, "assign").mockImplementation(() => {});
    await import("../src/scripts/secret");
    for (const key of "lucas dog") press(key, $("textarea"));
    expect(go).not.toHaveBeenCalled();
  });
});

describe("the game", () => {
  const start = async () => {
    vi.useFakeTimers();
    open("/lucas/");
    await import("../src/scripts/runner");
  };
  const phase = () => $("#runner").dataset.phase;
  const best = () => text($("#best"));

  it("starts with Space, ends at a letter and keeps the best score", async () => {
    await start();
    expect(best()).toBe("0");
    press(" ");
    expect(phase()).toBe("running");
    vi.advanceTimersByTime(8_000);
    expect(phase()).toBe("over");
    const points = text($("#points"));
    expect(Number(points)).toBeGreaterThan(5);
    expect(best()).toBe(points);
    expect(text($("#result"))).toContain("Good boy, Lucas!");
    expect(localStorage.getItem("lucas-best")).toBe(points);
  });

  it("ignores a late jump, then plays again", async () => {
    await start();
    press(" ");
    while (phase() === "running") vi.advanceTimersByTime(16);
    press(" ");
    expect(phase()).toBe("over");
    vi.advanceTimersByTime(600);
    press(" ");
    expect(phase()).toBe("running");
    vi.advanceTimersByTime(32);
    expect(text($("#points"))).toBe("0");
  });

  it("shows the best score of earlier visits and does not lower it", async () => {
    localStorage.setItem("lucas-best", "900");
    await start();
    expect(best()).toBe("900");
    press(" ");
    vi.advanceTimersByTime(8_000);
    expect(best()).toBe("900");
  });

  it("leaves Space to the other buttons", async () => {
    await start();
    press(" ", button("Colors"));
    expect(phase()).toBe("ready");
  });
});

describe("the 404", () => {
  it.each([
    ["/nope", "/nope"],
    ["/%3Cimg%20src=x%3E/", "/<img src=x>/"],
    ["/%E0%A4%A/", "/%E0%A4%A/"],
    [`/${"-".repeat(500)}/`, `/${"-".repeat(19)}…${"-".repeat(18)}/`],
  ])("names the address %s as plain text", async (path, shown) => {
    open(path, "dist/404.html");
    await import("../src/scripts/stage");
    expect($("#missing").textContent).toBe(shown);
    expect(document.querySelector("main img")).toBeNull();
  });
});

it("format text converts as you type and when the style changes", async () => {
  open("/format-text/");
  await import("../src/scripts/format-text");
  const field = $<HTMLTextAreaElement>("textarea");
  field.value = "my variable name";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  expect($("output").textContent).toBe("myVariableName");
  $<HTMLSelectElement>("select").value = "snake_case";
  $("select").dispatchEvent(new Event("input", { bubbles: true }));
  expect($("output").textContent).toBe("my_variable_name");
});
