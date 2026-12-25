import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const background = (page: Page) =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue(
      "--background-color",
    ),
  );
const palette = (page: Page) => page.locator("#colors");
const openPalette = (page: Page) =>
  page.getByRole("button", { name: "Colors", exact: true }).click();

test("the palette opens beside the page and closes easily", async ({
  page,
}) => {
  await page.goto("/");
  await expect(palette(page)).toBeHidden();
  await openPalette(page);
  await expect(palette(page)).toBeVisible();
  // The color under the mouse grows, which must not add scrollbars.
  await expect(palette(page)).toHaveCSS("overflow", "visible");
  await page.keyboard.press("Escape");
  await expect(palette(page)).toBeHidden();
  await openPalette(page);
  await page.mouse.click(5, 500);
  await expect(palette(page)).toBeHidden();
});

test("colors change as fast as someone clicks, and stay", async ({ page }) => {
  await page.goto("/");
  const first = await background(page);
  await openPalette(page);
  const surprise = page.getByRole("button", { name: "Surprise me" });
  const box = await surprise.boundingBox();
  if (!box) throw new Error("no button");
  // Faster than the animation, as an impatient visitor would.
  for (let i = 0; i < 4; i++) {
    await page.mouse.click(box.x + 20, box.y + 10);
    await page.waitForTimeout(60);
  }
  await expect(palette(page)).toBeVisible();
  const undo = page.getByRole("button", { name: "Undo" });
  for (let i = 0; i < 4; i++) await undo.click();
  await expect(undo).toBeDisabled();
  expect(await background(page)).toBe(first);

  await page.getByRole("button", { name: "Midnight" }).click();
  await expect(page.locator(".spread")).toHaveCount(0);
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(29, 43, 83)",
  );
  await page.goto("/projects/");
  expect(await background(page)).toBe("#1d2b53");
});

test("framed areas let a new color through", async ({ page }) => {
  for (const [path, framed] of [
    ["/", ".title-block"],
    ["/format-text/", "select, textarea, output"],
    ["/lucas/", ".game, .controls button"],
  ] as const) {
    await page.goto(path);
    const areas = await page.locator(framed).all();
    for (const area of areas)
      await expect(area).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.evaluate(() => {
      document.documentElement.classList.add("spreading");
    });
    for (const area of areas)
      await expect
        .soft(area, path)
        .toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
});

test("a job never looks like a personal project on a phone", async ({
  page,
}) => {
  await page.goto("/projects/");
  const width = () =>
    page
      .getByRole("heading", { name: "Work" })
      .last()
      .evaluate((heading) => heading.getBoundingClientRect().width);
  // Beside each other, one heading over the column is enough.
  expect(await width()).toBeLessThan(2);
  await page.setViewportSize({ width: 390, height: 800 });
  expect(await width()).toBeGreaterThan(50);
});

test("the keyboard focus shows on a project under the mouse", async ({
  page,
}) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "QuickSnip" });
  await link.hover();
  await page.keyboard.press("Tab");
  await link.focus();
  const caption = page.locator(".caption").first();
  await expect(caption).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(link).toHaveCSS("outline-style", "solid");
  await expect(link).not.toHaveCSS("outline-color", "rgb(0, 0, 0)");
});

test("the cursor follows the mouse and gives way to the palette", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await page.goto("/");
  await page.mouse.move(20, 400);
  const cursor = page.locator("#cursor");
  await expect(cursor).toBeVisible();
  // The margins outside the content had both cursors once.
  await expect(page.locator("html")).toHaveCSS("cursor", "none");
  await page.getByRole("link", { name: "All projects" }).hover();
  await expect(cursor).toHaveAttribute("data-state", "pointer");
  await page.locator("h1").hover();
  await expect(cursor).toHaveAttribute("data-state", "text");
  await page.evaluate(() => scrollTo(0, 0));
  await openPalette(page);
  const surprise = page.getByRole("button", { name: "Surprise me" });
  await surprise.hover();
  await expect(cursor).toBeHidden();
  await expect(surprise).not.toHaveCSS("cursor", "none");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("there is no custom cursor", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#cursor")).toHaveCount(0);
  });
});

test("a project turns under the mouse, unless motion is unwelcome", async ({
  page,
}) => {
  const cover = page.locator('[data-cover="cron-toolkit"]');
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const link = page.getByRole("link", { name: "cron-toolkit" });
  await link.hover();
  await page.waitForTimeout(300);
  await expect(cover.locator("canvas")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await link.hover({ position: { x: 5, y: 5 } });
  await expect(cover).toHaveClass(/live/);
  // The hands of its clock keep moving.
  const drawing = () =>
    cover.locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const before = await drawing();
  await expect.poll(drawing).not.toBe(before);
});

test("the names of the parts come back after a project turned", async ({
  page,
}) => {
  await page.goto("/projects/cron-toolkit/");
  const cover = page.locator('[data-cover="cron-toolkit"]');
  const names = cover.locator("svg");
  await expect(names).toHaveCSS("opacity", "1");
  await cover.hover();
  await expect(names).toHaveCSS("opacity", "0");
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(names).toHaveCSS("opacity", "1");
  await expect(cover.locator("canvas")).toHaveCount(0);
});
