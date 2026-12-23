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
      "https://blinqnetworks.com/ems/",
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

  it("only point to Andrew's own accounts, packages and employer", () => {
    const urls = projects.flatMap((p) => p.links).map((link) => link.url);
    for (const url of urls)
      expect(url).toMatch(
        /andrewaldasoro|^https:\/\/www\.npmjs\.com\/package\/cron-toolkit$|^https:\/\/blinqnetworks\.com\/ems\/$/,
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

describe("profile", () => {
  it("uses the name on the resume", () => {
    expect(profile.name).toBe("Andrew Aldasoro");
  });
});

describe("paths", () => {
  it("list every page the navbar can complete", () => {
    expect(paths).toContain("/projects/");
    expect(paths).toContain("/format-text/");
    for (const p of projects) expect(paths).toContain(`/projects/${p.slug}/`);
  });
});
