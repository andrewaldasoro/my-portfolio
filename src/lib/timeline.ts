import type { Month, Project } from "../data/types";

/** A job, and the personal projects started during it. */
export interface Era {
  job: Project;
  projects: Project[];
}

// Months are read as UTC: any zone west of it would show the month before.
const words = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const formatMonth = (month: Month): string =>
  words.format(new Date(`${month}-01T00:00:00Z`));

const newestFirst = (a: Project, b: Project) => b.start.localeCompare(a.start);

export function buildTimeline(projects: readonly Project[]): Era[] {
  const eras = projects
    .filter((project) => project.group === "professional")
    .sort(newestFirst)
    .map((job): Era => ({ job, projects: [] }));
  const personal = projects
    .filter((project) => project.group === "personal")
    .sort(newestFirst);
  for (const project of personal) {
    const era = eras.find(
      ({ job }) =>
        job.start <= project.start && (!job.end || project.start <= job.end),
    );
    if (!era) throw new Error(`No job covers the start of ${project.slug}`);
    era.projects.push(project);
  }
  return eras;
}

/** The figure number of each project's drawing: jobs come last. */
export function numberFigures(
  projects: readonly Project[],
): Map<string, number> {
  const eras = buildTimeline(projects);
  const ordered = [
    ...eras.flatMap((era) => era.projects),
    ...eras.map((era) => era.job),
  ];
  return new Map(ordered.map(({ slug }, i) => [slug, i + 1]));
}
