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
const press = (
  key: string,
  target: EventTarget = document.body,
  type = "keydown",
) =>
  target.dispatchEvent(
    new KeyboardEvent(type, {
      key,
      code: { " ": "Space", ArrowDown: key, ArrowUp: key }[key] ?? `Key${key}`,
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

  it("starts with Space, ends at the first obstacle and keeps the best score", async () => {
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

  it("ducks while the down arrow is held", async () => {
    await start();
    press("ArrowUp");
    expect(phase()).toBe("running");
    press("ArrowDown");
    expect($("#runner").dataset.low).toBe("true");
    press("ArrowDown", document.body, "keyup");
    expect($("#runner").dataset.low).toBe("false");
  });

  it("has buttons to jump and duck without a keyboard", async () => {
    await start();
    const touch = (name: string, type: string) =>
      button(name).dispatchEvent(new PointerEvent(type, { bubbles: true }));
    touch("Jump", "pointerdown");
    expect(phase()).toBe("running");
    touch("Duck", "pointerdown");
    expect($("#runner").dataset.low).toBe("true");
    touch("Duck", "pointerup");
    expect($("#runner").dataset.low).toBe("false");
  });

  it("lets the down arrow scroll the page when nobody is playing", async () => {
    await start();
    expect(press("ArrowDown")).toBe(true); // Nothing cancelled it.
    press(" ");
    expect(press("ArrowDown")).toBe(false);
  });

  // A focused game gets an outline from the browser at the next key.
  it("does not take the focus when clicked", async () => {
    await start();
    button("Colors").focus();
    for (const target of [$("#runner"), button("Jump"), button("Duck")]) {
      const click = new MouseEvent("mousedown", {
        bubbles: true,
        cancelable: true,
      });
      expect(target.dispatchEvent(click)).toBe(false);
      expect(document.activeElement).toBe(document.body);
    }
  });

  it("leaves Space to the other buttons", async () => {
    await start();
    press(" ", button("Colors"));
    expect(phase()).toBe("ready");
  });
});

describe("the sky of the game", () => {
  const DAY = "#8fd0f0";
  const start = async (own = "#1d2b53") => {
    vi.useFakeTimers();
    if (own) localStorage.setItem("background-color", own);
    open("/lucas/");
    await import("../src/scripts/colors");
    document.dispatchEvent(new Event("prerenderingchange"));
    await import("../src/scripts/runner");
  };
  const phase = () => $("#runner").dataset.phase;
  const finish = () => {
    while (phase() === "running") vi.advanceTimersByTime(16);
  };

  it("turns the whole page to day, little by little, and saves nothing", async () => {
    await start();
    expect(color()).toBe("#1d2b53");
    press(" ");
    vi.advanceTimersByTime(300);
    expect(color()).not.toBe("#1d2b53");
    expect(color()).not.toBe(DAY);
    vi.advanceTimersByTime(1_700);
    expect(phase()).toBe("running");
    expect(color()).toBe(DAY);
    expect(color("--color")).toBe("#000000");
    finish();
    expect(color()).toBe(DAY);
    expect(localStorage.getItem("background-color")).toBe("#1d2b53");
    expect(button("Midnight").ariaPressed).toBe("true");
  });

  it("gives the page back to a color chosen after a run, even the saved one", async () => {
    await start();
    press(" ");
    finish();
    button("Midnight").click();
    expect(color()).toBe("#1d2b53");
    expect(button("Undo").disabled).toBe(true);
    vi.advanceTimersByTime(600);
    press(" ");
    expect(color()).toBe("#1d2b53");
    vi.advanceTimersByTime(2_000);
    expect(color()).toBe(DAY);
  });

  it("goes on during a run when a color is chosen, and saves it", async () => {
    await start();
    press(" ");
    vi.advanceTimersByTime(2_000);
    button("Sunflower").click();
    expect(color()).toBe(DAY);
    expect(localStorage.getItem("background-color")).not.toBe("#1d2b53");
  });

  const comeBack = () => {
    const back = new Event("pageshow");
    Object.assign(back, { persisted: true });
    window.dispatchEvent(back);
  };

  it.each(["#1d2b53", ""])(
    "shows the own color (%s) again when coming back to the page",
    async (own) => {
      await start(own);
      const before = color();
      press(" ");
      finish();
      expect(color()).toBe(DAY);
      comeBack();
      expect(color()).toBe(before);
    },
  );

  it("goes back to the sky when the page returns in the middle of a run", async () => {
    await start();
    press(" ");
    vi.advanceTimersByTime(1_800);
    comeBack();
    vi.advanceTimersByTime(100);
    expect(phase()).toBe("running");
    expect(color()).toBe(DAY);
  });

  it("saves a chosen color that looks just like the sky", async () => {
    await start();
    press(" ");
    finish();
    button("Sky").click();
    expect(localStorage.getItem("background-color")).toBe(DAY);
    expect(button("Sky").ariaPressed).toBe("true");
    button("Undo").click();
    expect(color()).toBe("#1d2b53");
  });

  it("undoes the sky after a run", async () => {
    await start("#123456");
    press(" ");
    finish();
    button("Undo").click();
    expect(color()).toBe("#123456");
    expect(button("Undo").disabled).toBe(true);
  });
});

describe("the game in full screen", () => {
  const start = async () => {
    vi.useFakeTimers();
    open("/lucas/");
    await import("../src/scripts/runner");
  };
  const isFull = () => $("#game").classList.contains("full");
  const phase = () => $("#runner").dataset.phase;
  /** What the browser reports after entering or leaving full screen. */
  const report = (element: Element | null) => {
    vi.spyOn(document, "fullscreenElement", "get").mockReturnValue(element);
    document.dispatchEvent(new Event("fullscreenchange"));
  };

  beforeEach(() => {
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => null,
    });
  });

  it("opens only with its button, and closes with the same one", async () => {
    await start();
    press(" ");
    expect(isFull()).toBe(false);
    button("Full screen").click();
    expect(isFull()).toBe(true);
    // Nothing behind the game can be reached.
    expect($("header").inert).toBe(true);
    expect($("h1").inert).toBe(true);
    expect($("#game").closest("[inert]")).toBeNull();
    button("Close full screen").click();
    expect(isFull()).toBe(false);
    expect(document.querySelector("[inert]")).toBeNull();
    expect(button("Full screen")).toBeTruthy();
  });

  it("fills the page when the browser has no full screen or refuses it", async () => {
    await start();
    const game = $("#game");
    Object.assign(game, { requestFullscreen: undefined });
    button("Full screen").click();
    expect(isFull()).toBe(true);
    button("Close full screen").click();
    const refuse = vi.fn(() => Promise.reject(new Error("refused")));
    Object.assign(game, { requestFullscreen: refuse });
    button("Full screen").click();
    await Promise.resolve();
    expect(refuse).toHaveBeenCalledOnce();
    expect(isFull()).toBe(true);
  });

  it("closes when the phone leaves full screen by itself", async () => {
    await start();
    button("Full screen").click();
    report($("#game"));
    expect(isFull()).toBe(true);
    report(null);
    expect(isFull()).toBe(false);
  });

  it("ends the run when closed, and its score counts", async () => {
    await start();
    button("Full screen").click();
    press(" ");
    vi.advanceTimersByTime(1_500);
    expect(phase()).toBe("running");
    button("Close full screen").click();
    vi.advanceTimersByTime(50);
    expect(phase()).toBe("over");
    expect(Number(localStorage.getItem("lucas-best"))).toBeGreaterThan(5);
    expect(text($("#result"))).toContain("Good boy, Lucas!");
  });

  it("stays open after losing, to play again", async () => {
    await start();
    button("Full screen").click();
    press(" ");
    vi.advanceTimersByTime(8_000);
    expect(phase()).toBe("over");
    expect(isFull()).toBe(true);
    press(" ");
    expect(phase()).toBe("running");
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
