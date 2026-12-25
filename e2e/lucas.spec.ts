import { expect, test } from "./fixtures";
import { ink } from "./ink";

test.use({ allowErrors: /status of 404/ });

test("Lucas appears once the whole 404 is down, and can be played", async ({
  page,
}) => {
  await page.goto("/nope/");
  const lucas = page.getByRole("link", { name: "Play with Lucas" });
  const toggle = page.locator("#stage-toggle");
  await expect(lucas).toBeHidden();
  await toggle.click();
  await expect(lucas).toBeVisible({ timeout: 4_000 });
  await toggle.click();
  await expect(lucas).toBeHidden();
  await expect(page.locator("#stage")).toHaveAttribute("data-state", "whole");
  await toggle.click();
  await lucas.click({ timeout: 4_000 });
  await expect(page).toHaveURL("/lucas/");

  const game = page.locator("#runner");
  const root = page.locator("html");
  const own = await root.evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect.poll(() => ink(page, "#runner canvas")).toBeGreaterThan(500);
  await page.keyboard.press("Space");
  await expect(game).toHaveAttribute("data-phase", "running");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.down("ArrowDown");
  await expect(game).toHaveAttribute("data-low", "true");
  await page.keyboard.up("ArrowDown");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(game).toHaveAttribute("data-phase", "over", { timeout: 6_000 });
  // The whole page follows the sky, without a fade that trails behind.
  await expect(root).toHaveCSS("background-color", "rgb(143, 208, 240)");
  await page.waitForTimeout(600); // A late press must not restart it.
  await game.click();
  await expect(game).toHaveAttribute("data-phase", "running");

  // No outline over the game, neither after a click nor with the keyboard,
  // which underlines the text below instead.
  await page.keyboard.press("Space");
  await expect(game).not.toBeFocused();
  await page.keyboard.press("Tab");
  await game.focus();
  await expect(game).toHaveCSS("outline-style", "none");
  await expect(game.locator(".label")).toHaveCSS(
    "text-decoration-line",
    "underline",
  );

  // The visitor's own color was only covered, never lost.
  await page.goto("/projects/");
  await expect(root).toHaveCSS("background-color", own);
});
