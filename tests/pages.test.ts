// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { profile } from "../src/data/profile";
import { projects } from "../src/data/projects";
import { iconOf } from "../src/lib/theme-init";
import { numberFigures } from "../src/lib/timeline";
import { $, isBuilt, open, spoken, text } from "./built-page";

const visible = [
  "/",
  "/projects/",
  "/format-text/",
  ...projects.map((project) => `/projects/${project.slug}/`),
];
const pageOf = ({ slug }: { slug: string }) => `/projects/${slug}/`;
const links = () =>
  [...document.querySelectorAll("a[href^='/']:not([hidden])")].map(
    (a) => a.getAttribute("href") ?? "",
  );

const find = (parent: Element, selector: string): Element => {
  const found = parent.querySelector(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
};

describe("navigation", () => {
  it("reaches every page by clicking, except the hidden one", () => {
    const seen = new Set<string>();
    const queue = ["/"];
    for (let path = queue.pop(); path; path = queue.pop()) {
      if (seen.has(path)) continue;
      seen.add(path);
      open(path);
      queue.push(...links());
    }
    expect([...seen].sort()).toEqual([...visible].sort());
  });

  it.each([...visible, "/404/", "/offline/", "/lucas/"])(
    "has no dead links in %s",
    (path) => {
      open(path);
      for (const a of document.querySelectorAll("a[href^='/']"))
        expect(isBuilt(a.getAttribute("href") ?? "")).toBe(true);
    },
  );

  it("no longer has the page of a removed project", () => {
    expect(isBuilt("/projects/finger-chooser/")).toBe(false);
  });

  it.each([
    ["/", null],
    ["/projects/", "page"],
    ["/projects/quick-snip/", "true"],
  ])("marks the current section in %s", (path, current) => {
    open(path);
    const link = $("nav a[href='/projects/']");
    expect(link.getAttribute("aria-current")).toBe(current);
    expect(text($("nav a[href='/']"))).toBe(profile.name);
  });
});

describe("projects", () => {
  it.each(["/", "/projects/"])(
    "all have the same kind of cover in %s",
    (path) => {
      open(path);
      const cards = [...document.querySelectorAll("article")];
      expect(cards.length).toBeGreaterThanOrEqual(4);
      for (const card of cards) {
        expect(card.querySelector("[data-cover]"), text(card)).not.toBeNull();
        expect(card.querySelector("img, pre"), text(card)).toBeNull();
      }
    },
  );

  it.each(projects.map((p) => [p.slug, p] as const))(
    "%s shows its figure, dates, screenshots, links and code",
    (slug, project) => {
      open(`/projects/${slug}/`);
      expect(spoken($("h1"))).toBe(project.title);
      const figure = numberFigures(projects).get(slug);
      expect(text($(".figure"))).toBe(`Fig. ${figure}`);
      expect($(".dates time").getAttribute("datetime")).toBe(project.start);
      expect(
        [...document.querySelectorAll("main img")].map((i) =>
          i.getAttribute("alt"),
        ),
      ).toEqual(project.images.map((image) => image.alt));
      expect(
        [...document.querySelectorAll(".links a")].map((a) =>
          a.getAttribute("href"),
        ),
      ).toEqual(project.links.map((link) => link.url));
      expect(document.querySelector("main pre")?.textContent).toBe(
        project.code,
      );
    },
  );
});

it("leaves emojis out of the projects, beside engraved covers", () => {
  for (const path of ["/projects/", ...projects.map(pageOf)]) {
    open(path);
    expect(text($("main")), path).not.toMatch(/\p{Extended_Pictographic}/u);
  }
  open("/");
  for (const cell of document.querySelectorAll("article"))
    expect(text(cell)).not.toMatch(/\p{Extended_Pictographic}/u);
});

it("introduces Andrew and his projects in the timeline's order", () => {
  open("/");
  expect(spoken($("h1"))).toBe("Andrew Aldasoro");
  const cells = [...document.querySelectorAll("article")].map((cell) => [
    spoken(find(cell, "h3")),
    text(find(cell, ".figure")),
  ]);
  expect(cells).toEqual([
    ["QuickSnip", "Fig. 1"],
    ["Wedding invitation", "Fig. 2"],
    ["gocloak contribution", "Fig. 3"],
    ["cron-toolkit", "Fig. 4"],
  ]);
});

it("measures the name's lines in browsers without cap units too", () => {
  open("/");
  const styles = [...document.querySelectorAll("style")].map(text).join("");
  expect(styles).toMatch(/translateY\(-0?\.727em\)/);
});

it("tells the projects as a timeline, beside the job of their time", () => {
  open("/projects/");
  const eras = [...document.querySelectorAll(".era")].map((era) =>
    [...era.querySelectorAll("article")].map((entry) => [
      spoken(find(entry, "h3")),
      text(find(entry, ".dates")),
      text(find(entry, ".figure")),
    ]),
  );
  expect(eras).toEqual([
    [
      ["NetLiNQ EMS at BLiNQ Networks", "February 2021 to now", "Fig. 5"],
      ["QuickSnip", "October 2026", "Fig. 1"],
      ["Wedding invitation", "August 2025", "Fig. 2"],
      ["gocloak contribution", "July 2025", "Fig. 3"],
      ["cron-toolkit", "September 2021", "Fig. 4"],
    ],
    [
      [
        "Emergency dispatch at Thales",
        "August 2017 to September 2020",
        "Fig. 6",
      ],
    ],
  ]);
  // Nobody should take a personal project for work done for an employer.
  const headings = [...document.querySelectorAll(".era h2")];
  expect(headings.map((h) => spoken(h))).toEqual([
    "Work",
    "Personal projects",
    "Work",
  ]);
});

describe("drawings", () => {
  it.each([
    ["quick-snip", ["frozen screen", "selection", "annotation"]],
    ["wedding", []],
    ["gocloak", ["organization", "members"]],
    ["cron-toolkit", ["next run", "cron expression"]],
    ["blinq", ["wireless network"]],
    ["emergency-dispatch", ["responder", "incident"]],
  ])("of %s has its parts named", (slug, labels) => {
    open(`/projects/${slug}/`);
    const art = $(`[data-cover="${slug}"]`);
    expect(art.getAttribute("aria-hidden")).toBe("true");
    expect([...art.querySelectorAll("text")].map((t) => text(t))).toEqual(
      labels,
    );
  });
});

describe("social links", () => {
  it.each(["/", "/404/", "/offline/"])("are consistent in %s", (path) => {
    open(path);
    const items = [...document.querySelectorAll("a[rel~='me']")];
    expect(items.map((a) => text(a))).toEqual(
      profile.socials.map((s) => s.name),
    );
    items.forEach((a, i) => {
      expect(a.querySelector("svg use")).not.toBeNull();
      const tip = document.getElementById(
        a.getAttribute("aria-describedby") ?? "",
      );
      expect(tip && text(tip)).toBe(profile.socials[i]?.detail);
    });
  });
});

describe("title block", () => {
  it.each([
    ["/", "Home", 0],
    ["/projects/", "Projects", 5],
    ["/projects/quick-snip/", "QuickSnip", 5],
    ["/format-text/", "Format text", 5],
    ["/404/", "Not found", 0],
    ["/offline/", "No connection", 0],
  ])("signs %s as %s", (path, sheet, links) => {
    open(path);
    const block = $("footer.title-block");
    const values = [...block.querySelectorAll("dd")].map((dd) => text(dd));
    expect(values.slice(0, 2)).toEqual([profile.name, sheet]);
    expect(values[2]).toMatch(/^[A-Z][a-z]+ 20\d\d$/);
    expect(block.querySelectorAll("a[rel~='me']")).toHaveLength(links);
  });

  it("leaves the last word to Lucas", () => {
    open("/lucas/");
    expect(document.querySelector("footer")).toBeNull();
  });
});

it("tells search engines to skip the hidden and error pages", () => {
  for (const path of ["/404/", "/offline/", "/lucas/"]) {
    open(path);
    expect($("meta[name=robots]").getAttribute("content")).toBe("noindex");
  }
});

it("tells what the letters behind the page are, for whoever asks", () => {
  open("/");
  const about = $<HTMLDetailsElement>("#colors details");
  expect(about.open).toBe(false);
  expect(text(find(about, "summary"))).toBe("What are those letters?");
  expect(text(find(about, "p"))).toContain(profile.name);
});

it("credits Lucas at the end of his page", () => {
  open("/lucas/");
  const last = [...document.querySelectorAll("main p")].at(-1);
  expect(last && text(last)).toBe("In loving memory of Lucas");
});

describe("font", () => {
  const everywhere = [...visible, "/404/", "/offline/", "/lucas/"];

  it.each(everywhere)("has every character of %s", (path) => {
    open(path);
    const styles = [...document.querySelectorAll("style")].map(text).join("");
    const ranges = [
      ...(styles.match(/unicode-range:([^;}]+)/)?.[1] ?? "").matchAll(
        /U\+([\dA-F]+)(?:-([\dA-F]+))?/gi,
      ),
    ].map(([, from = "", to = from]) => [parseInt(from, 16), parseInt(to, 16)]);
    expect(ranges).not.toEqual([]);
    for (const other of document.querySelectorAll("script, style"))
      other.remove();
    const missing = [...(document.body.textContent ?? "")].filter((char) => {
      const code = char.codePointAt(0) ?? 0;
      // Emojis, and the mark that colors them, come from the device.
      if (/\s|\p{Extended_Pictographic}|\uFE0F/u.test(char)) return false;
      return !ranges.some(([from = 0, to = 0]) => from <= code && code <= to);
    });
    expect(missing).toEqual([]);
  });

  it.each(everywhere)("is requested early by %s", (path) => {
    open(path);
    const fonts = document.querySelectorAll("link[rel=preload][as=font]");
    expect(fonts).toHaveLength(1);
  });
});

it.each([
  ["/404/", iconOf("#ff6347")],
  ["/offline/", iconOf("#a9c1cf")],
])("%s has an icon in its own color", (path, icon) => {
  open(path);
  expect($("link[rel=icon]").getAttribute("href")).toBe(icon);
});
