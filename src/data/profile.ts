import type { Link } from "./types";

export const profile = {
  name: "Andrew Aldasoro",
  intro:
    "Full-stack developer in Canada. I build network management software in Go and Angular, and my own apps and open source on the side.",
  now: [
    "Building NetLiNQ EMS at BLiNQ Networks.",
    "Improving QuickSnip, my screenshot tool for macOS.",
    "Maintaining cron-toolkit after its 1.0 release.",
  ],
  socials: [
    { name: "GitHub", url: "https://github.com/andrewaldasoro" },
    { name: "LinkedIn", url: "https://www.linkedin.com/in/andrewaldasoro/" },
    { name: "CodePen", url: "https://codepen.io/andrewaldasoro/" },
    {
      name: "Codewars",
      url: "https://www.codewars.com/users/andrewaldasoro",
      detail: "4 kyu",
    },
    {
      name: "Bluesky",
      url: "https://bsky.app/profile/andrewaldasoro.com",
    },
  ] satisfies Link[],
} as const;
