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
      "Annotates with shapes, arrows, pen, marker, text and pixelate, with a keyboard shortcut for each tool.",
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
      "It has no runtime dependencies. Scheduling is built on Temporal, the new date and time tools in JavaScript, with a polyfill where a browser does not have them yet.",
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
    slug: "gocloak",
    title: "gocloak contribution",
    group: "personal",
    featured: false,
    summary:
      "Organization support for gocloak, the open source Go client for the Keycloak login server.",
    description: [
      "gocloak is a community library with more than 1,200 stars that lets Go programs manage Keycloak, an open source login and access server. It had no support for organizations, a Keycloak feature for grouping users by company, so I added it.",
      "My part is a small one in a big library. It builds on two earlier proposals by other contributors, and the maintainer added it to the main branch.",
    ],
    highlights: [
      "Creates, finds, updates and deletes organizations.",
      "Invites, adds, lists and removes their members.",
      "Covered by tests that run against a real Keycloak server.",
    ],
    stack: ["Go", "Keycloak", "REST"],
    links: [
      {
        name: "Pull request",
        url: "https://github.com/Nerzal/gocloak/pull/519",
      },
    ],
    images: [],
  },
  {
    slug: "blinq",
    title: "NetLiNQ EMS at BLiNQ Networks",
    group: "professional",
    featured: false,
    summary:
      "The platform operators use to set up, monitor and troubleshoot their wireless networks.",
    description: [
      "I have been a full-stack developer at BLiNQ Networks since 2021. I work on NetLiNQ EMS, a 5G network management platform that runs on Kubernetes, across its Go services, Angular interface and deployment tooling.",
    ],
    highlights: [
      "Led the move from a monolith to Go microservices, from planning the split to production, so services start and scale on their own.",
      "Designed the role-based access control in Keycloak, and later added single sign-on.",
      "Built a WebSocket service from scratch that keeps activity in sync without refreshing the page.",
      "Mentored six interns from their first commit to production.",
    ],
    stack: [
      "Go",
      "Angular",
      "TypeScript",
      "Kubernetes",
      "Helm",
      "Terraform",
      "Keycloak",
      "Kafka",
    ],
    links: [
      { name: "BLiNQ Networks", url: "https://blinqnetworks.com/" },
      { name: "Product page", url: "https://blinqnetworks.com/ems/" },
    ],
    images: [],
  },
  {
    slug: "emergency-dispatch",
    title: "Emergency dispatch at Thales",
    group: "professional",
    featured: false,
    summary:
      "An emergency call center platform and a city crisis map that helped responders act faster.",
    description: [
      "From 2017 to 2020 I was a software developer at Thales in Mexico City. I worked on a platform that put the systems an emergency operator needs on a single screen, and on a map that connected sensors and resources across the city.",
    ],
    highlights: [
      "The call center platform cut incident dispatch time from 48 to 23 seconds.",
      "The crisis map improved first-responder response times by 40%.",
      "I also built internal tools used across the company, with teams spread around the world.",
    ],
    stack: ["Angular", "TypeScript", "Node.js", "Elasticsearch", "Docker"],
    links: [{ name: "Thales", url: "https://www.thalesgroup.com/en" }],
    images: [],
  },
];
