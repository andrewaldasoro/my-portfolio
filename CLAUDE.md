# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio site (https://andrewaldasoro.me): Angular 20 standalone app with signals, SSR/prerendering, Tailwind 4 + SCSS, three.js background, GSAP cursor. `TODO` holds the backlog.

## Commands

pnpm only (enforced by `preinstall`). CI uses Node 24 and pnpm 10 and runs only `pnpm test`.

```bash
pnpm install
pnpm start                    # dev server; needs environment.development.ts, see below
pnpm build                    # production build + prerender → dist/my-portfolio/{browser,server}
pnpm lint                     # biome check (lint + format + import order)
pnpm lint --write             # apply safe fixes
pnpm test                     # *.spec.ts only
pnpm ng test --no-watch --include src/app/router.service.spec.ts   # single spec
pnpm vitest run src/utils.test.ts                                  # single plain test
```

- **`pnpm start` fails on a fresh clone** until you create the gitignored `src/environments/environment.development.ts`. Copy `environment.ts`, set `production: false`, and add a real Mapbox token if you need the map.
- Newer pnpm versions (seen with 12) end `pnpm install` with `ERR_PNPM_IGNORED_BUILDS`. The packages are still installed, and build and tests work.
- `pnpm lint` already reports errors on `main`, so compare against that baseline.

## Tests

The file suffix decides what runs:

- `*.spec.ts`: Angular tests using TestBed. Run by `ng test` (Vitest runner on the production build target). They cannot run through plain `vitest`.
- `*.test.ts`: framework-free tests for `src/*.ts` utilities. **Not picked up by `pnpm test` or CI**; run them with `pnpm vitest run src/utils.test.ts src/sentence-case.test.ts`.
- `*.skip.ts`: disabled on purpose (WebGL, Mapbox and `AppComponent` tests).

## Architecture

**Startup gate.** `AppComponent` renders the navbar, settings and router outlet only once `ConfigurationService.isConfigLoaded` is true. That service fetches `/assets/configuration.json` in the browser only, so prerendered/SSR HTML contains just "Loading...", and a failed fetch leaves the app stuck there. The `Configuration` type is derived from the JSON file, which is currently `{}`; the Mapbox token is actually read from `environment`.

**SSR safety.** Every route is also rendered on the server. Guard `window`, `document`, `localStorage` and WebGL with `isPlatformBrowser(PLATFORM_ID)`, as `AppComponent` does.

**Theming.** `ChangeColorService.changeColor()` builds a `Theme` (random background and inverted text color by default). `Theme.apply()` sets the `--background-color` and `--color` CSS variables on `body`, the `theme-color` meta tag and the favicon. `Theme.save()` persists to `localStorage`, which `AppComponent` restores at startup. Style with those CSS variables rather than fixed colors. The default colors are duplicated in `app.component.ts`, `styles.scss` and `index.html`.

**Navigation.** The navbar works like a shell prompt: `RouterService` turns the URL into breadcrumb segments, and `NavbarInputComponent` accepts typed paths (`..`, `a/b`, Tab to autocomplete). Autocomplete uses a hardcoded `routes` array in `navbar-input.component.ts`, so a new page must be added there as well as in `app.routes.ts`.

**Settings dialog.** It is opened by the `?dialog=settings` query param, and `DialogComponent.close()` removes the param.

**Background effects.** `BackgroundEffect` is an abstract class that owns the three.js renderer, animation loop and resize handling. Subclasses (letters, dots) supply textures, particles and opacity access. `AppComponent` picks the active one; tuning values are in `environment.backgroundEffects`. `init()` does nothing without WebGL.

**Custom cursor.** The native cursor is hidden globally (`cursor: none`) and replaced by `#cursor` in `index.html`, animated with GSAP. Elements opt in with `data-cursor="text"` or `"pointer"`, but listeners are attached once in the `AppComponent` constructor, so elements rendered later don't get them.

**Map (disabled).** `src/app/map/` draws Toronto Open Data neighbourhoods on Mapbox and caches them in `localStorage`. Its route is commented out in `app.routes.ts`.

## Present but not working or not wired up

- `pnpm serve:ssr` crashes at startup: `server.ts` uses the Express 4 route patterns `"*.*"` and `"*"`, which Express 5 rejects.
- `src/locale/*.xlf` translations are declared in `angular.json`, but the build has no `localize` option, so only English is produced.
- `amplify/` is the unmodified Amplify Gen 2 starter (Todo model); nothing in `src/` uses it.
- `Dockerfile` copies `./dist` to the nginx root, but the site is built into `dist/my-portfolio/browser`.
