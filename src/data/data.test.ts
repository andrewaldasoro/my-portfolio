import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { paths } from "./paths";
import { profile } from "./profile";
import { projects } from "./projects";

const bySlug = (slug: string) => projects.find((p) => p.slug === slug);

describe("projects", () => {
  it("have unique, URL-safe slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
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

  it("never link to the private wedding site or to employer systems", () => {
    expect(bySlug("wedding")?.links).toEqual([]);
    expect(bySlug("blinq")?.links).toEqual([]);
    expect(bySlug("blinq")?.images).toEqual([]);
  });
});

describe("links", () => {
  it("are all https", () => {
    const urls = [...projects.flatMap((p) => p.links), ...profile.socials].map(
      (link) => link.url,
    );
    for (const url of urls) expect(new URL(url).protocol, url).toBe("https:");
  });

  it("only point to Kev's own accounts and packages", () => {
    const urls = projects.flatMap((p) => p.links).map((link) => link.url);
    for (const url of urls)
      expect(url).toMatch(
        /andrewaldasoro|^https:\/\/www\.npmjs\.com\/package\/cron-toolkit$/,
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

describe("paths", () => {
  it("list every page the navbar can complete", () => {
    expect(paths).toContain("/projects/");
    expect(paths).toContain("/format-text/");
    for (const p of projects) expect(paths).toContain(`/projects/${p.slug}/`);
  });
});
