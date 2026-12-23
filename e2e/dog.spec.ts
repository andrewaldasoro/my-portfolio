import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.use({ allowErrors: /status of 404/ });

const game = (page: Page) => page.getByRole("button", { name: /Play/ });

test.describe("finding the dog", () => {
  test("typing its name in the navbar, which gives no hint", async ({
    page,
  }) => {
    await page.goto("/");
    const prompt = page.getByLabel(/Type a page/);
    await prompt.pressSequentially("do");
    await expect(page.locator("#prompt .hint")).toHaveText("");
    await prompt.pressSequentially("g");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/dog/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "You found the dog",
    );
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

  test("Space still types in the navbar", async ({ page }) => {
    await page.goto("/dog/");
    await page.getByLabel(/Type a page/).pressSequentially("a b");
    await expect(page.getByLabel(/Type a page/)).toHaveValue("a b");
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
