export type ProjectGroup = "professional" | "personal";

export interface ProjectImage {
  /** File name inside `src/assets/projects/<slug>/`. The first is the cover. */
  file: string;
  alt: string;
}

export interface Link {
  name: string;
  url: string;
  detail?: string;
}

export interface Project {
  slug: string;
  title: string;
  group: ProjectGroup;
  /** Shown on the home page. */
  featured: boolean;
  /** Card text and page description, at most 140 characters. */
  summary: string;
  description: string[];
  highlights: string[];
  stack: string[];
  links: Link[];
  images: ProjectImage[];
  /** Shown in place of a cover when there are no images. */
  code?: string;
}
