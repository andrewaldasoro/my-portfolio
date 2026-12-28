<div align="center">

<a href="https://andrewaldasoro.com"><img src="public/og.png" alt="Andrew Aldasoro, full-stack developer in Canada" width="720"></a>

# Andrew Aldasoro's portfolio

My projects, professional and personal, on a small and fast website.

**[andrewaldasoro.com](https://andrewaldasoro.com)** · [LinkedIn](https://www.linkedin.com/in/andrewaldasoro/) · [CodePen](https://codepen.io/andrewaldasoro/) · [Codewars](https://www.codewars.com/users/andrewaldasoro) · [Bluesky](https://bsky.app/profile/andrewaldasoro.com)

[![Test](https://github.com/andrewaldasoro/my-portfolio/actions/workflows/test.yml/badge.svg)](https://github.com/andrewaldasoro/my-portfolio/actions/workflows/test.yml)

</div>

|                                     Projects                                      |                                   Any color you like                                   |                            A page that does not exist                             |
| :-------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------: |
| ![The projects page, as a timeline beside each job](.github/images/projects.webp) | ![The home page in dark blue, with the color palette open](.github/images/colors.webp) | ![The 404 page, with its letters fallen in a pile](.github/images/not-found.webp) |

## Highlights

- **Light.** Static pages with no UI framework, ads or analytics. Each page has less than 10 kB of compressed JavaScript, and the build fails above that.
- **Drawn by the graphics card.** The letters in the background are a single WebGL2 draw call, made in a worker so the page stays responsive.
- **Colorful and readable.** Pick any background: the text turns black or white, whichever contrasts more.
- **Friendly when things go wrong.** The 404 page is made of letters you can knock down, and an offline page takes over when the connection drops.
- **For everyone.** It works with a keyboard, respects reduced motion, and every page passes automated accessibility checks.
- **A secret.** There is a hidden game, dedicated to a very good boy. No spoilers here.

## Built with

[Astro](https://astro.build) and TypeScript, with WebGL2, Canvas, web workers, a service worker and native view transitions from the browser. [Vitest](https://vitest.dev), [Playwright](https://playwright.dev) and [Biome](https://biomejs.dev) check it.

## Run it

You need [Node.js](https://nodejs.org) 24 and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev
```

| Command                 | What it does                                              |
| ----------------------- | --------------------------------------------------------- |
| `pnpm dev`              | Starts the site and reloads it as you edit                |
| `pnpm build`            | Builds the site into `dist/` and checks every page        |
| `pnpm verify`           | Lint, types, unit tests, build and site tests, in seconds |
| `pnpm verify --browser` | The same, plus the tests in a real Chrome window          |

## Find your way around

| Folder                          | What is inside                                                  |
| ------------------------------- | --------------------------------------------------------------- |
| `src/data/`                     | All the content: profile, projects and colors                   |
| `src/pages/`, `src/components/` | The pages and their parts                                       |
| `src/lib/`                      | Logic with no browser code: colors, falling letters, game rules |
| `src/scripts/`                  | What runs in the browser                                        |
| `tests/`, `e2e/`                | Tests of the built pages, without and with a real browser       |

To add a project, follow [the guide](.claude/skills/add-project/SKILL.md), written for people and for coding agents: an entry in `src/data/projects.ts`, a 3D model in `src/covers/`, and `pnpm covers` to draw it.

Every push to `main` is published by [AWS Amplify](https://aws.amazon.com/amplify/), with the settings in `amplify.jsonc`.

## License

The code is under the [Apache License 2.0](LICENSE). Social logos are from [Simple Icons](https://simpleicons.org). The font, [Inter Tight](src/assets/fonts), is under the [SIL Open Font License](src/assets/fonts/OFL.txt).
