import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { ink } from "./ink";

test.use({ allowErrors: /status of 404|ERR_INTERNET_DISCONNECTED/ });

const stage = (page: Page) => page.locator("#stage");
const toggle = (page: Page) => page.locator("#stage-toggle");

test("wrong addresses of any kind get the site's own page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const path of [
    "/nope",
    "/projects/nope/",
    "/a/b/c.txt",
    `/${"supercalifragilistic".repeat(80)}/`,
    "/folder".repeat(200),
    `/${encodeURIComponent("🐶".repeat(100))}/`,
  ]) {
    const response = await page.goto(path);
    const name = path.slice(0, 30);
    expect(response?.status(), name).toBe(404);
    await expect(page.locator("h1"), name).toHaveText("This page fell apart");
    const { overflow, lines, art } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      lines: document.querySelector("#missing")?.getClientRects().length,
      art: document.querySelector("#stage")?.clientHeight,
    }));
    expect(overflow, name).toBeLessThanOrEqual(0);
    expect(lines, name).toBeLessThanOrEqual(4);
    expect(art, name).toBeLessThan(150);
  }
});

test("letters fall under the mouse and fit after a resize", async ({
  page,
}) => {
  await page.goto("/nope/");
  await expect(stage(page)).toHaveAttribute("data-state", "whole");
  await expect.poll(() => ink(page, "#stage canvas")).toBeGreaterThan(500);
  const box = await stage(page).boundingBox();
  if (!box) throw new Error("no stage");
  await page.mouse.move(box.x, box.y + 60);
  await page.mouse.move(box.x + 700, box.y + 100, { steps: 15 });
  await expect(stage(page)).toHaveAttribute("data-state", "loose");
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(stage(page)).toHaveAttribute("data-state", "whole");
  await expect.poll(() => ink(page, "#stage canvas")).toBeGreaterThan(200);
});

test("with reduced motion, letters only fall on request", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/nope/");
  await page.waitForTimeout(2_000);
  await expect(stage(page)).toHaveAttribute("data-state", "whole");
  await toggle(page).focus();
  await page.keyboard.press("Enter");
  await expect(toggle(page)).toHaveText("Put it back together");
  await page.keyboard.press("Enter");
  await expect(toggle(page)).toHaveText("Knock it all down");
});

test.describe("offline", () => {
  test.use({ serviceWorkers: "allow" });

  test("Lucas is still there, and pages recover", async ({ page, context }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.goto("/lucas/");
    await page.keyboard.press("Space");
    await expect(page.locator("#runner")).toHaveAttribute(
      "data-phase",
      "running",
    );
    // The font is saved with the pages.
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter((font) => !font.family.includes("fallback"))
        .map((font) => font.status);
    });
    expect(fonts).toEqual(["loaded"]);
    await page.goto("/projects/");
    await expect(page.locator("h1")).toHaveText("This page drifted away");
    await toggle(page).click();
    await expect(stage(page)).toHaveAttribute("data-state", "loose");
    await context.setOffline(false);
    await expect(page.locator("h1")).toHaveText("Projects");
  });
});
