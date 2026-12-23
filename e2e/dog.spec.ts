import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.use({ allowErrors: /status of 404/ });

const game = (page: Page) => page.getByRole("button", { name: /Play/ });

test.describe("finding the dog", () => {
  test("typing its name anywhere", async ({ page }) => {
    await page.goto("/projects/");
    await page.keyboard.type("hot dog");
    await expect(page).toHaveURL("/dog/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "You found the dog",
    );
  });

  test("but not while writing something", async ({ page }) => {
    await page.goto("/format-text/");
    await page.getByLabel("Text", { exact: true }).pressSequentially("my dog");
    await page.waitForTimeout(300);
    await expect(page).toHaveURL("/format-text/");
    await expect(page.locator("output")).toHaveText("myDog");
  });

  test("knocking down the whole 404", async ({ page }) => {
    await page.goto("/nope/");
    const dog = page.getByRole("link", { name: "Play with the dog" });
    await expect(dog).toBeHidden();
    await page.locator("#stage-toggle").click();
    await expect(dog).toBeVisible({ timeout: 4_000 });
    await page.locator("#stage-toggle").click();
    await expect(dog).toBeHidden();
    await expect(page.locator("#stage")).toHaveAttribute("data-state", "whole");
    await page.locator("#stage-toggle").click();
    await dog.click({ timeout: 4_000 });
    await expect(page).toHaveURL("/dog/");
  });
});

test.describe("playing", () => {
  test("Space starts without scrolling, and again after losing", async ({
    page,
  }) => {
    await page.goto("/dog/");
    await page.keyboard.press("Space");
    await expect(game(page)).toHaveAttribute("data-phase", "running");
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(game(page)).toHaveAttribute("data-phase", "over", {
      timeout: 5_000,
    });
    await expect(page.locator("#score")).toContainText(/Score \d+/);
    await page.waitForTimeout(600); // A late key press must not restart it.
    await game(page).click();
    await expect(game(page)).toHaveAttribute("data-phase", "running");
  });

  test("Space still opens the colors when they have the focus", async ({
    page,
  }) => {
    await page.goto("/dog/");
    await page.getByRole("button", { name: "Colors", exact: true }).focus();
    await page.keyboard.press("Space");
    await expect(page.locator("#colors")).toBeVisible();
    await expect(game(page)).toHaveAttribute("data-phase", "ready");
  });

  test("the dog is drawn", async ({ page }) => {
    await page.goto("/dog/");
    const ink = () =>
      page.evaluate(() => {
        const canvas =
          document.querySelector<HTMLCanvasElement>("#runner canvas");
        const data = canvas
          ?.getContext("2d")
          ?.getImageData(0, 0, canvas.width, canvas.height).data;
        return data?.filter((value, i) => i % 4 === 3 && value > 0).length;
      });
    await expect.poll(ink).toBeGreaterThan(500);
  });
});
