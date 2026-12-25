import { afterEach, describe, expect, it, vi } from "vitest";
import type { Month, Project, ProjectGroup } from "../data/types";
import { buildTimeline, numberFigures } from "./timeline";

const project = (
  slug: string,
  group: ProjectGroup,
  start: Month,
  end?: Month,
): Project => ({
  slug,
  group,
  start,
  ...(end && { end }),
  title: slug,
  emoji: "🧪",
  featured: false,
  summary: "",
  description: [],
  highlights: [],
  stack: [],
  links: [],
  images: [],
});

const job = project("job", "professional", "2021-02");
const old = project("old", "professional", "2017-08", "2020-09");
const recent = project("recent", "personal", "2026-10");
const first = project("first", "personal", "2021-02");
const last = project("last", "personal", "2020-09");
const shuffled = [old, first, recent, job, last];

afterEach(() => vi.unstubAllEnvs());

describe("formatMonth", () => {
  it("writes months in words, in any time zone", async () => {
    vi.stubEnv("TZ", "America/Toronto");
    // The formatter keeps the zone it was created in.
    vi.resetModules();
    const { formatMonth } = await import("./timeline");
    expect(formatMonth("2026-10")).toBe("October 2026");
    expect(formatMonth("2021-02")).toBe("February 2021");
  });
});

describe("buildTimeline", () => {
  it("puts each project beside the job of its time, newest first", () => {
    const eras = buildTimeline(shuffled);
    expect(
      eras.map((era) => [era.job.slug, era.projects.map((p) => p.slug)]),
    ).toEqual([
      ["job", ["recent", "first"]], // first starts in the job's first month
      ["old", ["last"]], // last starts in the old job's last month
    ]);
  });

  it("refuses a project from between two jobs", () => {
    const between = project("between", "personal", "2020-11");
    expect(() => buildTimeline([job, old, between])).toThrow("between");
  });
});

describe("numberFigures", () => {
  it("numbers personal projects first, then jobs", () => {
    expect([...numberFigures(shuffled)]).toEqual([
      ["recent", 1],
      ["first", 2],
      ["last", 3],
      ["job", 4],
      ["old", 5],
    ]);
  });
});
