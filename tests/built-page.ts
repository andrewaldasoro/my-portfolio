import { existsSync, readFileSync } from "node:fs";
import { vi } from "vitest";
import type { Tone } from "../src/lib/theme-init";

const fileOf = (path: string) =>
  `dist${path.replace(/\/$/, "/index.html")}`.replace(
    /^dist\/404\/.*/,
    "dist/404.html",
  );

export const isBuilt = (path: string) => existsSync(fileOf(path));

/**
 * Shows a page of the built site in the simulated browser. Of its scripts, only
 * the one that finds the colors before the first paint runs.
 */
export function open(path: string, file = fileOf(path)): void {
  const page = readFileSync(file, "utf8");
  const html = page
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^[\s\S]*?<html[^>]*>|<\/html>[\s\S]*$/g, "");
  const { happyDOM } = window as unknown as {
    happyDOM: { setURL(url: string): void };
  };
  happyDOM.setURL(`http://localhost${path}`);
  const root = document.documentElement;
  for (const name of root.getAttributeNames()) root.removeAttribute(name);
  const [, own = ""] = page.match(/<html([^>]*)>/) ?? [];
  for (const [, name = "", value = ""] of own.matchAll(/([\w-]+)="([^"]*)"/g))
    root.setAttribute(name, value);
  root.innerHTML = html;
  const [, themeScript = ""] = page.match(/<script>([\s\S]*?)<\/script>/) ?? [];
  new Function(themeScript)();
}

export const $ = <T extends Element = HTMLElement>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
};

export const text = (element: Element) =>
  (element.textContent ?? "").replace(/\s+/g, " ").trim();

/** The text without what screen readers skip, such as emojis. */
export function spoken(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]"))
    hidden.remove();
  return text(copy);
}

export function button(name: string): HTMLButtonElement {
  const label = (element: Element) =>
    element.getAttribute("aria-label") ?? spoken(element);
  const found = [...document.querySelectorAll("button")].find(
    (b) => label(b) === name,
  );
  if (!found) throw new Error(`There is no button called ${name}`);
  return found;
}

/** Scripts listen for as long as a page lives: end the page with each test. */
export function trackListeners(): () => void {
  const added: Parameters<Document["removeEventListener"]>[] = [];
  const spy = vi.spyOn(document, "addEventListener");
  const add =
    spy.getMockImplementation() ?? Document.prototype.addEventListener;
  spy.mockImplementation((...args: Parameters<typeof add>) => {
    added.push(args as (typeof added)[number]);
    add.apply(document, args);
  });
  return () => {
    for (const args of added) document.removeEventListener(...args);
  };
}

let system: Tone = "light";
let onSystem: (() => void)[] = [];

/** Changes the mode of the visitor's computer. */
export function setSystem(tone: Tone): void {
  system = tone;
  for (const listener of onSystem) listener();
}

/**
 * What the simulated browser lacks: no motion, no drawing, a real width, and a
 * computer in light mode.
 */
export function fakeBrowser(): void {
  system = "light";
  onSystem = [];
  vi.stubGlobal("matchMedia", (query: string) => {
    const dark = query.includes("prefers-color-scheme: dark");
    return {
      get matches() {
        return !dark || system === "dark";
      },
      addEventListener(_: string, listener: () => void) {
        if (dark) onSystem.push(listener);
      },
    };
  });
  const nothing = new Proxy({}, { get: () => () => {}, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => nothing) as never;
  Object.defineProperty(HTMLCanvasElement.prototype, "clientWidth", {
    configurable: true,
    get: () => 800,
  });
}
