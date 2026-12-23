import type { Social } from "./types";

export const profile = {
  name: "Andrew Aldasoro",
  intro:
    "Full-stack developer in Canada. I build network management software in Go and Angular, and my own apps and open source on the side.",
  // Each one links to the project with that slug.
  now: [
    {
      doing: "Building",
      name: "NetLiNQ EMS",
      detail: "at BLiNQ Networks",
      slug: "blinq",
    },
    {
      doing: "Improving",
      name: "QuickSnip",
      detail: "my screenshot tool for macOS",
      slug: "quick-snip",
    },
    {
      doing: "Maintaining",
      name: "cron-toolkit",
      detail: "after its 1.0 release",
      slug: "cron-toolkit",
    },
  ],
  // `detail` shows on hover and focus: nothing important goes only there.
  socials: [
    {
      name: "GitHub",
      url: "https://github.com/andrewaldasoro",
      detail: "My code and open source work",
    },
    {
      name: "LinkedIn",
      url: "https://www.linkedin.com/in/andrewaldasoro/",
      detail: "My experience and contact",
    },
    {
      name: "CodePen",
      url: "https://codepen.io/andrewaldasoro/",
      detail: "Small front-end experiments",
    },
    {
      name: "Codewars",
      url: "https://www.codewars.com/users/andrewaldasoro",
      detail: "Code challenges, rank 4 kyu",
    },
    {
      name: "Bluesky",
      url: "https://bsky.app/profile/andrewaldasoro.com",
      detail: "@andrewaldasoro.com",
    },
  ] satisfies Social[],
} as const;
