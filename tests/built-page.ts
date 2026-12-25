import { existsSync, readFileSync } from "node:fs";
import { vi } from "vitest";

const fileOf = (path: string) =>
  `dist${path.replace(/\/$/, "/index.html")}`.replace(
    /^dist\/404\/.*/,
    "dist/404.html",
  );

export const isBuilt = (path: string) => existsSync(fileOf(path));

/** Shows a page of the built site in the simulated browser, without scripts. */
export function open(path: string, file = fileOf(path)): void {
  const html = readFileSync(file, "utf8")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/^[\s\S]*?<html[^>]*>|<\/html>[\s\S]*$/g, "");
  const { happyDOM } = window as unknown as {
    happyDOM: { setURL(url: string): void };
  };
  happyDOM.setURL(`http://localhost${path}`);
  document.documentElement.removeAttribute("style");
  document.documentElement.innerHTML = html;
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

/** What the simulated browser lacks: no motion, no drawing, a real width. */
export function fakeBrowser(): void {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
  }));
  const nothing = new Proxy({}, { get: () => () => {}, set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => nothing) as never;
  Object.defineProperty(HTMLCanvasElement.prototype, "clientWidth", {
    configurable: true,
    get: () => 800,
  });
}
