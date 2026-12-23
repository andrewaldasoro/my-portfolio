import type { Project } from "./types";

export const projects: readonly Project[] = [
  {
    slug: "quick-snip",
    title: "QuickSnip",
    group: "personal",
    featured: true,
    summary:
      "A fast macOS screenshot tool: freeze the screen, select, annotate, then copy or save.",
    description: [
      "QuickSnip lives in the menu bar. Press a hotkey and every display freezes, so menus, tooltips and moving windows are captured exactly as they were. Drag over an area or click a window, annotate it, then copy or save at full Retina resolution.",
      "Captures never leave the Mac: there are no accounts and no uploads. The only network request is the update check.",
    ],
    highlights: [
      "Reads the text inside any capture on the device, with Apple's Vision framework.",
      "Annotates with shapes, arrows, pen, marker, text and pixelate, all from the keyboard.",
      "Releases are built by GitHub Actions with checksums, a signed provenance attestation and a software bill of materials.",
    ],
    stack: ["Swift", "SwiftUI", "AppKit", "ScreenCaptureKit", "Vision"],
    links: [
      {
        name: "Website",
        url: "https://andrewaldasoro.github.io/quick-snip/",
      },
      { name: "GitHub", url: "https://github.com/andrewaldasoro/quick-snip" },
    ],
    images: [
      {
        file: "annotate.webp",
        alt: "Illustration of QuickSnip: a selected area with an arrow, a pixelated email and the toolbar below",
      },
      {
        file: "website.webp",
        alt: "The QuickSnip website, with the headline Show exactly what you mean",
      },
    ],
  },
  {
    slug: "wedding",
    title: "Wedding invitation",
    group: "personal",
    featured: true,
    summary:
      "Our digital invitation: RSVPs, WhatsApp reminders, QR passes at the door and a shared photo album.",
    description: [
      "I built the invitation for my own wedding, and it grew into the system that ran the day. Each guest opened a personal link to see the details and confirm. Accepted guests received a QR pass, and the planners scanned it at the door to find their table on a map of the room.",
      "Once the event was over, the same site turned into a thank-you page where guests share their photos.",
    ],
    highlights: [
      "Guests upload full-size photos straight to storage through short-lived signed links.",
      "Admins and wedding planners have separate permissions, enforced on the server.",
      "A simulated clock makes every date-dependent state testable, from the countdown to the day after.",
    ],
    stack: [
      "React",
      "TypeScript",
      "Vite",
      "Supabase",
      "Deno",
      "Python",
      "Cloudflare R2",
      "Playwright",
    ],
    links: [],
    images: [
      {
        file: "check-in.webp",
        alt: "The door check-in screen, with a sample guest found by name and their table number",
      },
      {
        file: "program.webp",
        alt: "The invitation on a phone, showing the schedule of the day",
      },
    ],
  },
  {
    slug: "cron-toolkit",
    title: "cron-toolkit",
    group: "personal",
    featured: true,
    summary:
      "A TypeScript library that validates, explains and schedules cron expressions in any time zone.",
    description: [
      "cron-toolkit parses, validates, formats and converts Quartz and Unix cron expressions, describes them in English, Spanish or French, and computes the next and previous runs in any time zone.",
      "It has no runtime dependencies. Everything is built on Temporal and Intl, the date tools that come with JavaScript.",
    ],
    highlights: [
      "Daylight saving changes are handled the way the scheduler that runs the job handles them.",
      "Errors carry a stable code and the field at fault, so an interface can highlight the problem in its own words.",
      "Each part is a separate import, so an app only ships what it uses.",
    ],
    stack: ["TypeScript", "Temporal", "Intl", "Vitest"],
    links: [
      { name: "npm", url: "https://www.npmjs.com/package/cron-toolkit" },
      {
        name: "GitHub",
        url: "https://github.com/andrewaldasoro/cron-toolkit",
      },
    ],
    images: [],
    code: `describe("*/15 9-17 * * MON-FRI");
// "Every 15 minutes,
//  between 9:00 AM and 5:59 PM,
//  Monday through Friday"`,
  },
  {
    slug: "finger-chooser",
    title: "Finger Chooser",
    group: "personal",
    featured: true,
    summary:
      "Everyone puts a finger on the screen and it picks who goes first, or splits you into teams.",
    description: [
      "A quick, fair way for a group to decide. Everyone holds a finger on one touchscreen and each finger gets its own colored circle. Three seconds later it picks up to eight winners, or splits the group into teams.",
      "When all the fingers lift, it resets itself for the next round.",
    ],
    highlights: [
      "Tracks every finger separately with the browser's own touch events.",
      "A single winner is revealed by the screen closing in on their finger.",
      "The selection rules are separate from the screen, so they are fully unit tested.",
    ],
    stack: ["Astro", "JavaScript", "Canvas", "GSAP"],
    links: [
      {
        name: "GitHub",
        url: "https://github.com/andrewaldasoro/finger-chooser",
      },
    ],
    images: [
      {
        file: "winners.webp",
        alt: "Five fingers on the screen after choosing: two large circles are the winners",
      },
      {
        file: "fingers.webp",
        alt: "Five colored circles, one under each finger, while the countdown runs",
      },
    ],
  },
  {
    slug: "blinq",
    title: "Network management at BLiNQ Networks",
    group: "professional",
    featured: false,
    summary:
      "Full-stack work on the software operators use to manage their wireless networks.",
    description: [
      "At BLiNQ Networks I work on the web application and backend services that operators use to manage their network equipment.",
      "This is my employer's product, so I keep the details for a conversation.",
    ],
    highlights: [],
    stack: ["Go", "Angular", "TypeScript", "Kubernetes"],
    links: [],
    images: [],
  },
];
