import type { ImageMetadata } from "astro";
import type { Project } from "../data/types";

const files = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/projects/*/*.{png,jpg,webp}",
  { eager: true },
);

/** The project's images with their files resolved, cover first. */
export function projectImages(project: Project) {
  return project.images.map(({ file, alt }) => {
    const found = files[`../assets/projects/${project.slug}/${file}`];
    if (!found) throw new Error(`Missing image: ${project.slug}/${file}`);
    return { src: found.default, alt };
  });
}
