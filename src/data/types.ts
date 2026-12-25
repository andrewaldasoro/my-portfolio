export type ProjectGroup = "professional" | "personal";

/** As in "2026-10". */
export type Month = `${number}-${number}`;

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
  /** Shown beside the title, and hidden from screen readers. */
  emoji: string;
  group: ProjectGroup;
  /** A personal project must start during a job: the timeline needs one. */
  start: Month;
  /** Only for a job that is over. */
  end?: Month;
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
