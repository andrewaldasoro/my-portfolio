# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Portfolio at https://andrewaldasoro.com, an add-on to Andrew Aldasoro's resume for recruiters. Static Astro site on AWS Amplify. Speed is a feature: no UI framework, no browser dependencies, under 10 kB of compressed JavaScript per page and one font of 14 kB.

## Commands

pnpm only; the version is pinned by `packageManager`. Node version is in `.nvmrc`.

```bash
pnpm verify             # lint, types, unit tests, build, site tests: 3 seconds, no windows
pnpm verify --browser   # the same plus the browser tests: before a push
pnpm dev
pnpm build              # astro build, then scripts/check-dist.mjs
pnpm covers <slug>      # draw the cover of a project from its model
pnpm lint               # Biome; add --write to fix
pnpm test               # unit tests in src/
pnpm vitest run src/lib/color.test.ts        # one unit test file
pnpm build && pnpm vitest run --dir tests    # tests of the built site
pnpm test:e2e lucas     # one browser test file, in a visible window of the installed Chrome
pnpm test:e2e --last-failed
```

CI runs everything but the browser tests.

Astro's `dev` and `preview` detach into the background when an agent starts them; stop them with `pnpm astro dev stop`, or pass `--ignore-lock` to stay attached.

TypeScript stays on 6 until `@astrojs/check` accepts 7.

## Architecture

- `src/data/`: all content, typed. Pages and cards derive from `projects.ts`; `data.test.ts` enforces the content rules. Every project needs a start month and an engraved cover, used everywhere; screenshots and code samples only show inside the project.
- `src/lib/`: pure logic, unit-tested, no DOM. `timeline.ts` orders the projects, puts each personal one beside the job it started during (the build fails if there is none), and numbers the drawings: `Fig. n` is the same on every page.
- `src/scripts/`: browser behavior, covered by `tests/` and `e2e/`. Small enough that Astro inlines it, and the CSS, into each page.

**Theme.** `--background-color` and `--color` on `<html>` drive every color. Text is black or white, whichever contrasts more (`readableText`), and that decides if a background is light or dark (`toneOf`). The visitor has a mode (light, dark or system, the default) and a color for each tone, saved together as `theme`. The navbar only offers the colors of the tone in use (`src/data/palette.ts`), and an own color of the other tone changes the mode. The functions of `src/lib/theme-init.ts` are inlined in `<head>` from their source to paint before the first frame, so they can only use each other. Scripts take them from `window.theme`: importing them would send them twice. A page can fix its colors with `Base`'s `background` prop, as the 404 does. `colors.ts` runs the panel, follows the computer in system, and announces changes with a `themechange` event on `document`. The favicon has the visitor's color (`iconOf`), never the sky of Lucas's game.

**Background.** `background.ts` hands a canvas to `background.worker.ts`, which draws all letters in one instanced WebGL2 call. The shader derives position, letter and fade from `gl_InstanceID`, so no per-letter data is uploaded, and the clock and hash are absolute so the pattern matches from page to page. The letters are those of the name (`LETTERS`), as "What are those letters?" tells in the menu of colors, in a faint ink of the text's color: the opposite one is nearly invisible on pale and very dark backgrounds. Without WebGL2 in workers the canvas is removed.

**404 and offline.** Both use `Lost.astro`: a word made of letters that fall (`gravity`) or drift (0) when touched. The physics are in `src/lib/loose-letters.ts`, the drawing and input in `src/scripts/stage.ts`. `service-worker.js` only serves `/offline/` (or `/lucas/`) when a page cannot load, and is not registered in development. `trailingSlash` stays `"ignore"`: with `"always"`, Astro answers `/nope` with its own 404 page.

**Easter egg.** `/lucas/` is a hidden game in memory of Andrew's boxer, Lucas. Keep its tone warm: he never gets hurt, and losing still says he is a good boy. It opens by typing `lucas` or `dog` anywhere (`src/scripts/secret.ts`), or from the dog that walks in once every letter of the 404 is down. He jumps over what is on the ground and ducks under birds; a flock can only be ducked. Bigger things arrive with the score (`SINCE`), and a test checks that each one can be cleared at every speed it appears at. While he runs, the whole page follows the sky (`src/lib/sky.ts`), a day of two minutes whatever his speed: the game sends a `sky` event, and `colors.ts` paints it without saving, so the visitor's own color comes back on the next page. Touch screens get a button for full screen: CSS fills the page (`.full`), because iPhones only give real full screen to videos, and the browser's own is added where it exists. Rules are in `src/lib/runner.ts`, drawings in `src/lib/lucas.ts`, `obstacles.ts` and `pixel-font.ts` (the score), as rows of dots. The only dedication is the credit at the end of the page. Do not link to it from visible pages.

**Inline scripts.** Pages must not load script files, or the saved offline copy breaks; `check-dist.mjs` enforces it. Code imported by two scripts of one page becomes a file: import it from one of them.

**The look: a technical drawing.** 1px lines with square corners in `--color`, drawings as thin lines with hatching, and a title block at the end of every page (`Base`'s `sheet` prop) except Lucas's, where the dedication comes last. Give framed areas the `sheet` class and boxed links or buttons the `boxed` class: both let a new color spread through. Emojis go in `<span class="emoji" aria-hidden="true">`, but never with the projects: they clash with the engraved covers. The lines through the name on the home page are measured in `cap` and `ex`, and moved with a transform, because the edges of boxes are rounded to whole pixels.

**Font.** Inter Tight everywhere, so every device shows the same letters; its "d" and "l" are exactly as tall as its capitals. Astro's `fonts` setting serves one 14 kB file that only holds the characters the site uses. A test fails when a page needs another one: `src/assets/fonts/README.md` tells how to add it. The letters behind the pages and those of the 404 page keep the fonts of the system.

**Covers.** Each project is a 3D model in `src/covers/`, a distance function in GLSL. `pnpm covers` draws its still images in `src/assets/covers/`, and a test fails when a model changed after that. One image is a mask for both the ink and the paper, so it follows every color. Under a mouse or the keyboard focus, `covers.ts` loads the model and swaps the image for a live WebGL2 drawing (`engraver.ts`, the same code that draws the images). It keeps the image with reduced motion, on slow computers and where shaders would block the page.

**Adding a project.** Follow `.claude/skills/add-project/SKILL.md`. It also explains how to model a cover.

**Text over the letters.** Give anything that has to be read the `clear` class.

**Navigation.** Real page loads with native cross-document view transitions; `ProjectCover` sets a shared `view-transition-name` per project. Chromium prerenders hovered links through speculation rules, so scripts may run before the page is visible. URLs end with `/`.

**Custom cursor.** Created only for a mouse. The native cursor is hidden by a class added on the first move, and is kept inside popovers because they render above everything. Mark large text with `data-cursor="text"`.

## Design

Simple and easy to use comes first: visitors are recruiters in a hurry. Everything they need is a visible, clearly named link or button, never something to type, guess or discover. Every page is reachable by clicking, which a test checks.

Everything visible is custom, with no framework or browser default pages. Andrew likes something playful in unexpected places, made from the site's own idea (letters, random color) and not copied from others. Those details are extras: nobody has to notice or understand them. They also work with a keyboard and respect reduced motion.

## Tests

Work with `pnpm verify`. Open the browser only for what changed (`pnpm test:e2e <file>`) or failed (`--last-failed`), and for everything once before a push.

- `src/**/*.test.ts`: pure logic and content rules.
- `tests/`: the built pages and their scripts in happy-dom. New behavior is tested here by default.
- `e2e/`: only what needs a real browser: canvas, layout, hover, cursor, animation, offline, accessibility. Check several pages in one test instead of adding a test per page.

Playwright uses one worker on purpose. Starting many copies of Chrome made it crash and macOS report it. `e2e/fixtures.ts` fails any test whose page logs an error, and the service worker is blocked except in the offline test.

## Content rules

- Use the name Andrew Aldasoro, as on the resume.
- Employers (BLiNQ, Thales): only what the resume already tells recruiters, plus public product pages. No repo names, internal architecture, customer details or screenshots.
- The wedding repo is private and its site is unlisted: no links, and no real guest details or photos in images.
- This repo is public. Andrew approves new images and employer text before they are pushed.

## Hosting

The newer AWS Amplify (`amplify.app`), not Amplify Hosting (`amplifyapp.com`): their documentation and settings differ. `amplify.jsonc` holds the build settings. It runs `pnpm build:amplify`, which adds Amazon's Astro adapter and writes `.amplify/`. Amplify ignores the `404.html` of a static site, so that build is a "server" with every page prerendered: its only function answers unknown addresses with the 404 page. `check-dist.mjs` fails without it. That build replaces `dist/`, so run `pnpm build` again before the site tests.

DNS is on Cloudflare. On `andrewaldasoro.com`, the `_atproto` TXT record is what verifies the Bluesky handle: keep it.
