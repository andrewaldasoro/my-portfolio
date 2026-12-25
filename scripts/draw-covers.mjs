// Draws the still covers of the projects: `node scripts/draw-covers.mjs`.
// Run it after a change to src/scripts/engraver.ts, and commit the images.
import { mkdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { chromium } from "@playwright/test";
import sharp from "sharp";

/** CSS pixels. The lines are as thin in both, so one cannot replace the other. */
const widths = { small: 240, large: 640 };
const folder = "src/assets/covers";

const code = stripTypeScriptTypes(
  readFileSync("src/scripts/engraver.ts", "utf8"),
);
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false });
const page = await browser.newPage();
const images = await page.evaluate(
  async ([code, widths]) => {
    const { createEngraver, scenes } = await import(
      URL.createObjectURL(new Blob([code], { type: "text/javascript" }))
    );
    const engraver = createEngraver();
    const images = [];
    for (const slug of Object.keys(scenes)) {
      while (engraver.ready(slug) === undefined)
        await new Promise((resolve) => setTimeout(resolve, 20));
      if (!engraver.ready(slug)) throw new Error(`${slug} does not compile`);
      for (const [name, width] of Object.entries(widths)) {
        const height = width / 1.6;
        const view = { slug, yaw: 0, pitch: 0, hover: 0, time: 0 };
        // White lines on black, transparent around: a mask for each color.
        const drawn = engraver.draw(view, { width, height, ratio: 4 }, 1, 1);
        images.push([`${slug}-${name}`, width, drawn.toDataURL()]);
      }
    }
    return images;
  },
  [code, widths],
);
await browser.close();

for (const [name, width, url] of images) {
  const { size } = await sharp(Buffer.from(url.split(",")[1], "base64"))
    .resize(width * 2)
    .webp({ quality: 60, alphaQuality: 60, effort: 6 })
    .toFile(`${folder}/${name}.webp`);
  console.log(`${name}: ${(size / 1000).toFixed(1)} kB`);
}
