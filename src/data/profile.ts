import type { Link } from "./types";

export const profile = {
  name: "Kev Aldasoro",
  intro:
    "Full-stack developer in Canada. I build web apps, the services behind them and, lately, a Mac app.",
  now: [
    "Improving QuickSnip, my screenshot tool for macOS.",
    "Maintaining cron-toolkit after its 1.0 release.",
    "Building network management software at BLiNQ Networks.",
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
