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
  await page.goto("/");
  const block = page.locator(".title-block");
  await expect(block).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.evaluate(() => {
    document.documentElement.classList.add("spreading");
  });
  await expect(block).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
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
