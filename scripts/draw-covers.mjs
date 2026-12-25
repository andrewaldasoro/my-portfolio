// Draws the still covers of the projects from their models in src/covers/.
// `pnpm covers` draws all of them, and `pnpm covers quick-snip` only one.
// It also makes .astro/covers/<slug>.png, to look at the result.
import { createHash } from "node:crypto";
import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

/** CSS pixels. The lines are as thin in both, so one cannot replace the other. */
const widths = { small: 240, large: 640 };
const folder = "src/assets/covers";
const sheets = ".astro/covers";
/** Tells the tests which version of a model its images show. */
const record = `${folder}/drawn.json`;

const all = globSync("src/covers/*.glsl").map((f) => basename(f, ".glsl"));
const asked = process.argv.slice(2);
const unknown = asked.filter((slug) => !all.includes(slug));
if (unknown.length > 0) {
  console.error(`There is no src/covers/${unknown[0]}.glsl`);
  process.exit(1);
}
const models = (asked.length > 0 ? asked : all).sort().map((slug) => ({
  slug,
  model: readFileSync(`src/covers/${slug}.glsl`, "utf8"),
}));

/** Runs in the browser. */
async function draw([code, model, widths]) {
  // What is wrong with a model, which the site has no use for.
  const problems = [];
  const { prototype } = WebGL2RenderingContext;
  const { compileShader } = prototype;
  prototype.compileShader = function (shader) {
    compileShader.call(this, shader);
    if (!this.getShaderParameter(shader, this.COMPILE_STATUS))
      problems.push(this.getShaderInfoLog(shader));
  };
  const { createEngraver } = await import(
    URL.createObjectURL(new Blob([code], { type: "text/javascript" }))
  );
  const engraver = createEngraver();
  if (!engraver) return { problems: ["Chrome cannot use WebGL 2 here"] };
  while (engraver.ready(model) === undefined)
    await new Promise((resolve) => setTimeout(resolve, 20));
  if (!engraver.ready(model)) return { problems };

  const rest = { model, yaw: 0, pitch: 0, hover: 0, time: 0 };
  const size = (width, ratio) => ({ width, height: width / 1.6, ratio });
  // White lines on black, transparent around: a mask for each color.
  const images = Object.entries(widths).map(([name, width]) => [
    name,
    width,
    engraver.draw(rest, size(width, 4), 1, 1).toDataURL(),
  ]);

  /** The sides where the object, and not only its shadow, is cut. */
  const cutSides = (view) => {
    const from = engraver.draw(view, size(200, 1), 1, 1);
    const copy = new OffscreenCanvas(from.width, from.height);
    const context = copy.getContext("2d");
    context.drawImage(from, 0, 0);
    const { width: w, height: h } = copy;
    const solid = (...area) =>
      context.getImageData(...area).data.some((v, i) => i % 4 === 3 && v > 250);
    return Object.entries({
      top: [0, 0, w, 1],
      bottom: [0, h - 1, w, 1],
      left: [0, 0, 1, h],
      right: [w - 1, 0, 1, h],
    }).flatMap(([side, area]) => (solid(...area) ? [side] : []));
  };
  const turned = [-0.75, 0, 0.75].flatMap((yaw) =>
    [-0.22, 0.22].map((pitch) => ({
      ...rest,
      yaw,
      pitch,
      hover: 1,
      time: 1.3,
    })),
  );

  const sheet = document.createElement("canvas");
  const [w, h] = [640, 400];
  sheet.width = w * 3;
  sheet.height = h * 2;
  const context = sheet.getContext("2d");
  const cell = (n, name, color, ink, view, width = w) => {
    const [x, y] = [(n % 3) * w, Math.floor(n / 3) * h];
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
    const image = engraver.draw(view, size(width, 2), ink, 0.22);
    const height = width / 1.6;
    const [left, top] = [x + (w - width) / 2, y + (h - height) / 2];
    context.drawImage(image, left, top, width, height);
    context.fillStyle = ink ? "white" : "black";
    context.font = "16px system-ui";
    context.fillText(name, x + 12, y + 24);
  };
  cell(0, "at rest", "#f5ce4d", 0, rest);
  // Rulers for the names of the parts, see ProjectArt.astro.
  context.font = "11px system-ui";
  for (let x = 20; x < 320; x += 20) {
    context.fillRect(x * 2, h - 8, 1, 8);
    context.fillText(String(x), x * 2 - 8, h - 12);
  }
  for (let y = 40; y < 200; y += 20) {
    context.fillRect(0, y * 2, 8, 1);
    context.fillText(String(y), 12, y * 2 + 4);
  }
  cell(1, "on a dark color", "#1d2b53", 1, rest);
  cell(2, "as small as on the projects page", "#f5ce4d", 0, rest, 208);
  cell(3, "pointed at from the left", "#f3efe6", 0, turned[5]);
  cell(4, "pointed at", "#f3efe6", 0, { ...turned[3], pitch: 0 });
  cell(5, "pointed at from the right", "#f3efe6", 0, turned[0]);
  return {
    problems,
    images,
    sheet: sheet.toDataURL(),
    cut: cutSides(rest),
    cutTurned: [...new Set(turned.flatMap(cutSides))],
  };
}

const bytes = (url) => Buffer.from(url.split(",")[1], "base64");
const code = stripTypeScriptTypes(
  readFileSync("src/scripts/engraver.ts", "utf8"),
);
const drawn = JSON.parse(readFileSync(record, "utf8"));
mkdirSync(sheets, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: false });
for (const { slug, model } of models) {
  const page = await browser.newPage();
  const result = await page.evaluate(draw, [code, model, widths]);
  await page.close();
  if (!result.images) {
    console.error(`FAIL ${slug}: src/covers/${slug}.glsl does not compile`);
    console.error(result.problems.join("\n"));
    process.exitCode = 1;
    continue;
  }
  writeFileSync(`${sheets}/${slug}.png`, bytes(result.sheet));
  if (result.cut.length > 0) {
    console.error(
      `FAIL ${slug} is cut at the ${result.cut.join(" and ")}: raise SIZE or move CENTER. Look at ${sheets}/${slug}.png`,
    );
    process.exitCode = 1;
    continue;
  }
  const sizes = [];
  for (const [name, width, url] of result.images) {
    const { size } = await sharp(bytes(url))
      .resize(width * 2)
      .webp({ quality: 60, alphaQuality: 60, effort: 6 })
      .toFile(`${folder}/${slug}-${name}.webp`);
    sizes.push(`${name} ${(size / 1000).toFixed(0)} kB`);
  }
  drawn[slug] = createHash("sha256").update(model).digest("hex").slice(0, 12);
  console.log(`ok   ${slug} (${sizes.join(", ")}): ${sheets}/${slug}.png`);
  if (result.cutTurned.length > 0)
    console.log(
      `     cut at the ${result.cutTurned.join(" and ")} when it turns`,
    );
}
await browser.close();

const known = Object.entries(drawn).filter(([slug]) => all.includes(slug));
writeFileSync(
  record,
  `${JSON.stringify(Object.fromEntries(known.sort()), null, 2)}\n`,
);
