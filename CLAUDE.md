# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Portfolio at https://andrewaldasoro.com, an add-on to Andrew Aldasoro's resume for recruiters. Static Astro site on AWS Amplify Hosting. Speed is a feature: no UI framework, no browser dependencies, under 10 kB of compressed JavaScript per page.

## Commands

pnpm only; the version is pinned by `packageManager`. Node version is in `.nvmrc`.

```bash
pnpm verify         # every check below, prints only failures; run it before each commit
pnpm dev
pnpm build          # astro build, then scripts/check-dist.mjs (metadata and JavaScript budget)
pnpm check          # types, including .astro files
pnpm lint           # Biome; add --write to fix
pnpm test           # unit tests in src/
pnpm vitest run src/lib/color.test.ts        # one unit test file
pnpm test:e2e       # builds, then Playwright in a visible window of the installed Chrome
pnpm test:e2e e2e/background.spec.ts -g still   # one browser test
```

CI runs lint, check, test and build. It does not run the browser tests, so run them locally after changing `src/scripts/`, components or styles.

Astro's `dev` and `preview` detach into the background when an agent starts them; stop them with `pnpm astro dev stop`, or pass `--ignore-lock` to stay attached.

TypeScript stays on 6 until `@astrojs/check` accepts 7.

## Architecture

- `src/data/`: all content, typed. Pages and cards derive from `projects.ts`; `data.test.ts` enforces the content rules. The first image of a project is its cover; without images the cover shows a drawing from `ProjectArt.astro`, `code` or the stack.
- `src/lib/`: pure logic, unit-tested, no DOM.
- `src/scripts/`: browser behavior, covered by `e2e/`. Small enough that Astro inlines it, and the CSS, into each page.

**Theme.** `--background-color` and `--color` on `<html>` drive every color. Backgrounds are random; text is black or white, whichever contrasts more (`readableText`). `applySavedTheme` runs inline in `<head>` before the first paint: its source is stringified, so it cannot reference anything outside its own body, and a test keeps its math equal to `readableText`. A page can fix its colors with `Base`'s `background` prop, as the 404 does. `colors.ts` runs the palette in the navbar (`src/data/palette.ts`) and announces changes with a `themechange` event on `document`.

**Background.** `background.ts` hands a canvas to `background.worker.ts`, which draws all letters in one instanced WebGL2 call. The shader derives position, letter and fade from `gl_InstanceID`, so no per-letter data is uploaded, and the clock and hash are absolute so the pattern matches from page to page. Without WebGL2 in workers the canvas is removed.

**404 and offline.** Both use `Lost.astro`: a word made of letters that fall (`gravity`) or drift (0) when touched. The physics are in `src/lib/loose-letters.ts`, the drawing and input in `src/scripts/stage.ts`. `service-worker.js` only serves `/offline/` (or `/dog/`) when a page cannot load, and is not registered in development. `trailingSlash` stays `"ignore"`: with `"always"`, Astro answers `/nope` with its own 404 page.

**Easter egg.** `/dog/` is a hidden game (rules in `src/lib/runner.ts`). It opens by typing `dog` anywhere (`src/scripts/secret.ts`), or from the dog that walks in once every letter of the 404 is down. Do not link to it from visible pages.

**Inline scripts.** Pages must not load script files, or the saved offline copy breaks; `check-dist.mjs` enforces it. Code imported by two scripts of one page becomes a file: import it from one of them.

**Text over the letters.** Give anything that has to be read the `clear` class.

**Navigation.** Real page loads with native cross-document view transitions; `ProjectCover` sets a shared `view-transition-name` per project. Chromium prerenders hovered links through speculation rules, so scripts may run before the page is visible. URLs end with `/`.

**Custom cursor.** Created only for a mouse. The native cursor is hidden by a class added on the first move, and is kept inside popovers because they render above everything. Mark large text with `data-cursor="text"`.

## Design

Simple and easy to use comes first: visitors are recruiters in a hurry. Everything they need is a visible, clearly named link or button, never something to type, guess or discover. Every page is reachable by clicking, which a test checks.

Everything visible is custom, with no framework or browser default pages. Andrew likes something playful in unexpected places, made from the site's own idea (letters, random color) and not copied from others. Those details are extras: nobody has to notice or understand them. They also work with a keyboard and respect reduced motion.

## Tests

Browser tests import `test` from `e2e/fixtures.ts`, which fails any test whose page logs an error. `quality.spec.ts` checks accessibility and dead links on every page. Playwright blocks the service worker except in the offline test.

## Content rules

- Use the name Andrew Aldasoro, as on the resume.
- Employers (BLiNQ, Thales): only what the resume already tells recruiters, plus public product pages. No repo names, internal architecture, customer details or screenshots.
- The wedding repo is private and its site is unlisted: no links, and no real guest details or photos in images.
- This repo is public. Andrew approves new images and employer text before they are pushed.

## Hosting

`amplify.yml` builds, `customHttp.yml` sets headers. The 404 rule (`/<*>` to `/404.html`, type 404) lives in the Amplify console; an SPA rewrite to `/index.html` there would hide the real pages. On `andrewaldasoro.com`, the `_atproto` TXT record is what verifies the Bluesky handle: keep it.
