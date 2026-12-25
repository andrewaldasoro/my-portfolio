---

name: add-project
description: Use when adding a project to this portfolio, or when creating or changing a project's engraved 3D cover, its GLSL model or the names of its parts.
---

# Add a project

A project is an entry in `src/data/projects.ts` and a 3D model in `src/covers/`. Every page, link and "Fig. n" comes from those two.

## Before writing

The site is public and tells recruiters only what is true. Ask Andrew for what you cannot find: the month it started, his part in it, what may be linked. For work done for an employer, use only what his resume says, plus public product pages. Follow the "Content rules" in `CLAUDE.md`.

## Steps

1. **Data.** Add the entry to `src/data/projects.ts`; `types.ts` explains each field. The summary is at most 140 characters. No emojis. A personal project must start during a job. The home page shows exactly four: `featured: true` on a new one means `false` on another, which is Andrew's choice.
2. **Screenshots**, if any: `src/assets/projects/<slug>/`, listed in `images`. Without real people, customers or private details.
3. **Cover.** Write `src/covers/<slug>.glsl` (see below), then run `pnpm covers <slug>` and open `test-results/covers/<slug>.png`. Repeat until it is good.
4. **Names of parts**, optional: up to three in `parts` of `src/components/ProjectArt.astro`, in words that the project's text uses. Positions are on a drawing of 320 by 200, and the names stand at its right, from x 299. Look at them on the project's page, in a window at least 1200 pixels wide.
5. **Tests.** `pnpm verify` fails where tests list the projects on purpose: the figures in `src/data/data.test.ts` (a new project renumbers the older ones), and the home page, timeline and names of parts in `tests/pages.test.ts`. Update those lists. Any other failure is a mistake to fix.
6. **Browser.** Run `pnpm verify --browser` once, before a push.
7. **Approval.** Show Andrew the sheet from step 3 and the texts. He approves new images and employer text before they are pushed.

## A good cover

- One object, or a small scene, that tells what the project does. Not a logo, and not a generic laptop or gear.
- Recognizable at 208 pixels wide: a few big shapes, and nothing important thinner than 0.04.
- Mostly paper, with ink for the two or three parts that matter.
- Something happens when it is pointed at, and it tells the story: a selection lifts, a clock runs, a car drives the route.
- Stands on the ground, or floats just above it, so its shadow makes sense.

## The model

`map` returns the distance from `p` to the object, and its material. x goes right, y up, z toward the visitor. The object is about 3 units tall.

```glsl
// A letter that comes out of its box.
#define YAW 0.5      // how it is turned at rest, in radians
#define PITCH 0.35   // how much it is seen from above
#define FLOOR -1.1   // height of the ground: the lowest point of the object
#define SIZE 1.7     // half of the height that fits in the cover
#define CENTER -0.1  // height in the middle of the cover

vec2 map(vec3 p) {
  // A box, hollow: a shape minus another one is max(a, -b).
  float outside = box(p - vec3(0, -0.6, 0), vec3(1.1, 0.5, 0.7), 0.03);
  float inside = box(p - vec3(0, -0.4, 0), vec3(1.0, 0.5, 0.6), 0.03);
  vec2 r = vec2(max(outside, -inside), 0.0);

  // The letter goes up while it is pointed at.
  vec3 q = p - vec3(0, 0.15 + 0.35 * H + 0.04 * H * sin(T * 3.0), 0);
  r = add(r, box(q, vec3(0.8, 0.55, 0.05), 0.02), 0.0);

  // Its seal, in ink.
  return add(r, extrude(length(q.xy) - 0.16, q.z - 0.05, 0.04, 0.01), 1.0);
}
```

| Available                                       | What it is                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| `H`                                             | 0 at rest, 1 when pointed at, and between them on the way                            |
| `T`                                             | seconds it has been pointed at                                                       |
| `add(r, distance, material)`                    | joins a part: 0 is paper, 1 is ink, 2 is shaded                                      |
| `box(p, halfSize, rounding)`                    | a box                                                                                |
| `stick(p, from, to, radius)`                    | a line with round ends                                                               |
| `extrude(flat, z, halfDepth, rounding)`         | gives depth to a flat shape: `extrude(length(p.xz) - 0.4, p.y, 0.1, 0.02)` is a disc |
| `rect(p.xy, halfSize, rounding)`, `heart(p.xy)` | flat shapes                                                                          |
| `length(p) - radius`                            | a ball                                                                               |
| `p.xz *= rot(angle)`                            | turns what comes after it                                                            |

- **Multiply by `H` what moves with `T`**, so the still image and the first moving frame are the same.
- **Repeat with symmetry**, not with more parts: `p.x = abs(p.x)` draws both sides. `cron-toolkit.glsl` repeats five asterisks, and `blinq.glsl` the four legs of a tower.
- **Holes, dents or missing pieces in the drawing** come from a distance that is too long, after scaling or bending. Multiply it by 0.7.
- **"Cut at the top"**: raise `SIZE`, or move `CENTER` toward that side. A cut at rest fails; one while it turns is a warning, but fix it too.
- `pnpm covers` reports GLSL mistakes with their line in your file.
- After a change to `src/scripts/engraver.ts`, run `pnpm covers` without a name: it affects every cover.
