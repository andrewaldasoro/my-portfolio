// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { profile } from "../src/data/profile";
import { projects } from "../src/data/projects";
import { $, isBuilt, open, text } from "./built-page";

const visible = [
  "/",
  "/projects/",
  "/format-text/",
  ...projects.map((project) => `/projects/${project.slug}/`),
];
const links = () =>
  [...document.querySelectorAll("a[href^='/']:not([hidden])")].map(
    (a) => a.getAttribute("href") ?? "",
  );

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
        expect(card.querySelector(".cover svg"), text(card)).not.toBeNull();
        expect(card.querySelector("img, pre"), text(card)).toBeNull();
      }
    },
  );

  it.each(projects.map((p) => [p.slug, p] as const))(
    "%s shows all its screenshots, links and code",
    (slug, project) => {
      open(`/projects/${slug}/`);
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

it("tells search engines to skip the hidden and error pages", () => {
  for (const path of ["/404/", "/offline/", "/lucas/"]) {
    open(path);
    expect($("meta[name=robots]").getAttribute("content")).toBe("noindex");
  }
});

it("credits Lucas at the end of his page", () => {
  open("/lucas/");
  const last = document.querySelector("main p:last-of-type");
  expect(last && text(last)).toBe("In loving memory of Lucas");
});

it("links what Andrew is doing now to each project", () => {
  open("/");
  const rows = [...document.querySelectorAll<HTMLAnchorElement>(".now a")];
  expect(rows.map((row) => row.getAttribute("href"))).toEqual([
    "/projects/blinq/",
    "/projects/quick-snip/",
    "/projects/cron-toolkit/",
  ]);
  // Read aloud, each row is still a sentence.
  expect(rows.map((row) => text(row))).toEqual([
    "Building NetLiNQ EMS at BLiNQ Networks",
    "Improving QuickSnip my screenshot tool for macOS",
    "Maintaining cron-toolkit after its 1.0 release",
  ]);
});
