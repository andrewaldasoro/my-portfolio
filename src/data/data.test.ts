import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { describe, expect, it } from "vitest";
import drawn from "../assets/covers/drawn.json";
import { numberFigures } from "../lib/timeline";
import { profile } from "./profile";
import { projects } from "./projects";

const bySlug = (slug: string) => projects.find((p) => p.slug === slug);

describe("projects", () => {
  it("have unique, URL-safe slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("tell when they started, and which figure they are", () => {
    expect([...numberFigures(projects)]).toEqual([
      ["quick-snip", 1],
      ["wedding", 2],
      ["gocloak", 3],
      ["cron-toolkit", 4],
      ["blinq", 5],
      ["emergency-dispatch", 6],
    ]);
    for (const p of projects)
      expect(p.start, p.slug).toMatch(/^20\d\d-(0[1-9]|1[0-2])$/);
  });

  it("have an engraved cover each, drawn after its last change", () => {
    const models = globSync("src/covers/*.glsl").map((f) =>
      basename(f, ".glsl"),
    );
    expect(models.sort()).toEqual(projects.map((p) => p.slug).sort());
    for (const slug of models) {
      const help = `run: pnpm covers ${slug}`;
      const model = readFileSync(`src/covers/${slug}.glsl`);
      const version = createHash("sha256").update(model).digest("hex");
      expect(version.slice(0, 12), help).toBe(
        (drawn as Record<string, string>)[slug],
      );
      for (const size of ["small", "large"])
        expect(existsSync(`src/assets/covers/${slug}-${size}.webp`), help).toBe(
          true,
        );
    }
  });

  it("have summaries that fit a card", () => {
    for (const p of projects)
      expect(p.summary.length, p.slug).toBeLessThanOrEqual(140);
  });

  it("feature exactly four on the home page", () => {
    expect(projects.filter((p) => p.featured)).toHaveLength(4);
  });

  it("have alt text and an existing file for every image", () => {
    for (const p of projects)
      for (const image of p.images) {
        expect(image.alt.length, image.file).toBeGreaterThan(10);
        expect(
          existsSync(`src/assets/projects/${p.slug}/${image.file}`),
          `${p.slug}/${image.file}`,
        ).toBe(true);
      }
  });

  it("never link to the private wedding site", () => {
    expect(bySlug("wedding")?.links).toEqual([]);
  });

  it("show only public information about employers", () => {
    const professional = projects.filter((p) => p.group === "professional");
    expect(professional.map((p) => p.slug)).toEqual([
      "blinq",
      "emergency-dispatch",
    ]);
    for (const p of professional) expect(p.images, p.slug).toEqual([]);
    expect(professional.flatMap((p) => p.links).map((l) => l.url)).toEqual([
      "https://blinqnetworks.com/",
      "https://blinqnetworks.com/ems/",
      "https://www.thalesgroup.com/en",
    ]);
  });
});

describe("links", () => {
  it("are all https", () => {
    const urls = [...projects.flatMap((p) => p.links), ...profile.socials].map(
      (link) => link.url,
    );
    for (const url of urls) expect(new URL(url).protocol, url).toBe("https:");
  });

  it("only point to Andrew's own work and employers", () => {
    const urls = projects.flatMap((p) => p.links).map((link) => link.url);
    for (const url of urls)
      expect(url).toMatch(
        /andrewaldasoro|npmjs\.com\/package\/cron-toolkit$|github\.com\/Nerzal\/gocloak\/pull\/519$|^https:\/\/blinqnetworks\.com\/|^https:\/\/www\.thalesgroup\.com\/en$/,
      );
  });

  it("include every social profile", () => {
    expect(profile.socials.map((s) => s.name)).toEqual([
      "GitHub",
      "LinkedIn",
      "CodePen",
      "Codewars",
      "Bluesky",
    ]);
  });
});

it("social links all have a short detail", () => {
  for (const { name, detail } of profile.socials) {
    expect(detail.length, name).toBeGreaterThan(5);
    expect(detail.length, name).toBeLessThanOrEqual(32);
  }
});

describe("profile", () => {
  it("uses the name on the resume", () => {
    expect(profile.name).toBe("Andrew Aldasoro");
  });
});
