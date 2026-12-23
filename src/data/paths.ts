import { projects } from "./projects";

/** Every page the navbar can complete, most useful first. */
export const paths: readonly string[] = [
  "/projects/",
  "/format-text/",
  ...projects.map((project) => `/projects/${project.slug}/`),
];
