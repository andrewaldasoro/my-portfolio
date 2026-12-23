import type { Social } from "./types";

export const profile = {
  name: "Andrew Aldasoro",
  intro:
    "Full-stack developer in Canada. I build network management software in Go and Angular, and my own apps and open source on the side.",
  now: [
    "Building NetLiNQ EMS at BLiNQ Networks.",
    "Improving QuickSnip, my screenshot tool for macOS.",
    "Maintaining cron-toolkit after its 1.0 release.",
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
