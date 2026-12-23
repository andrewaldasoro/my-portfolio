export type ProjectGroup = "professional" | "personal";

export interface ProjectImage {
  /** File name inside `src/assets/projects/<slug>/`. Shown inside the project. */
  file: string;
  alt: string;
}

export interface Link {
  name: string;
  url: string;
}

export interface Social extends Link {
  /** A few words shown on hover and focus. */
  detail: string;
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
  /** A sample shown inside the project. */
  code?: string;
}
